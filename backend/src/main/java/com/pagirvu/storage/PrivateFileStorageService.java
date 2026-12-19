package com.pagirvu.storage;

import com.pagirvu.entity.StoredPrivateFile;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.repository.StoredPrivateFileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Stores uploaded verification documents and NGO QR images strictly inside PostgreSQL private storage
 * (with optional local disk mirror/fallback) so files remain available across container restarts,
 * validating file size, content type, and magic bytes, with path-traversal protection.
 */
@Service
public class PrivateFileStorageService {

    private static final long MAX_FILE_BYTES = 2L * 1024L * 1024L;
    private static final Set<String> DOC_TYPES = Set.of("application/pdf", "image/jpeg", "image/png");
    private static final Set<String> QR_TYPES = Set.of("image/png", "image/jpeg", "image/webp");

    private final Path rootLocation;
    private final StoredPrivateFileRepository storedPrivateFileRepository;

    public PrivateFileStorageService(
            @Value("${app.storage.private-dir}") String storagePath,
            StoredPrivateFileRepository storedPrivateFileRepository
    ) {
        this.rootLocation = Paths.get(storagePath).toAbsolutePath().normalize();
        this.storedPrivateFileRepository = storedPrivateFileRepository;
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize private storage directory", ex);
        }
    }

    public StoredFileResult storeVerificationDocument(UUID ownerId, MultipartFile file) {
        return storeInternal("verification-docs/" + ownerId, file, DOC_TYPES, "Only JPG, PNG, or PDF files are accepted.");
    }

    public StoredFileResult storePaymentQr(UUID ngoId, MultipartFile file) {
        return storeInternal("ngo-qr/" + ngoId, file, QR_TYPES, "Only PNG, JPG, or WEBP QR images are accepted.");
    }

    public StoredFileResult storeSampleVerificationPng(UUID ownerId, String filename, byte[] pngBytes) {
        validateMagicBytes("image/png", pngBytes);
        return writeBytes("verification-docs/" + ownerId, filename, "image/png", pngBytes);
    }

    public void deleteStoredFile(String relativeReference) {
        if (relativeReference == null || relativeReference.isBlank()) {
            return;
        }
        storedPrivateFileRepository.deleteById(relativeReference);
        try {
            Path resolved = rootLocation.resolve(relativeReference).normalize();
            if (resolved.startsWith(rootLocation)) {
                Files.deleteIfExists(resolved);
            }
        } catch (IOException ex) {
            // Best-effort cleanup of local mirror
        }
    }

    public Resource loadAsResource(String relativeReference) {
        if (relativeReference == null || relativeReference.isBlank()) {
            throw new ResourceNotFoundException("Stored file reference is missing.");
        }

        Optional<StoredPrivateFile> dbFile = storedPrivateFileRepository.findById(relativeReference);
        if (dbFile.isPresent() && dbFile.get().getFileData() != null && dbFile.get().getFileData().length > 0) {
            return new ByteArrayResource(dbFile.get().getFileData());
        }

        try {
            Path resolved = rootLocation.resolve(relativeReference).normalize();
            if (!resolved.startsWith(rootLocation)) {
                throw new BadRequestException("Invalid file reference path.");
            }
            Resource resource = new UrlResource(resolved.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Stored private file not found.");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Invalid stored private file reference.");
        }
    }

    private StoredFileResult storeInternal(
            String subDir,
            MultipartFile file,
            Set<String> allowedTypes,
            String typeErrorMsg
    ) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file must not be empty.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new BadRequestException("File size exceeds 2 MB maximum limit.");
        }
        String normalizedType = normalizeContentType(file.getContentType(), file.getOriginalFilename());
        if (normalizedType == null || !allowedTypes.contains(normalizedType)) {
            throw new BadRequestException(typeErrorMsg);
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Failed to read uploaded file.");
        }
        validateMagicBytes(normalizedType, bytes);
        return writeBytes(subDir, file.getOriginalFilename(), normalizedType, bytes);
    }

    private String normalizeContentType(String rawContentType, String filename) {
        String lower = rawContentType != null ? rawContentType.toLowerCase(Locale.ROOT).trim() : "";
        if ("image/jpg".equals(lower) || "image/pjpeg".equals(lower)) {
            return "image/jpeg";
        }
        if ("image/x-png".equals(lower)) {
            return "image/png";
        }
        if (lower.isEmpty() || "application/octet-stream".equals(lower)) {
            String lowerName = filename != null ? filename.toLowerCase(Locale.ROOT) : "";
            if (lowerName.endsWith(".pdf")) return "application/pdf";
            if (lowerName.endsWith(".png")) return "image/png";
            if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) return "image/jpeg";
            if (lowerName.endsWith(".webp")) return "image/webp";
            return null;
        }
        return lower;
    }

    private StoredFileResult writeBytes(String subDir, String rawFilename, String normalizedType, byte[] bytes) {
        String originalName = sanitizeOriginalFilename(rawFilename);
        String ext = extensionForContentType(normalizedType);
        String relativePath = subDir + "/" + UUID.randomUUID() + ext;
        Path target = rootLocation.resolve(relativePath).normalize();
        if (!target.startsWith(rootLocation)) {
            throw new BadRequestException("Invalid target storage path.");
        }

        StoredPrivateFile dbFile = new StoredPrivateFile();
        dbFile.setFileReference(relativePath);
        dbFile.setContentType(normalizedType);
        dbFile.setFileSizeBytes(bytes.length);
        dbFile.setFileData(bytes);
        storedPrivateFileRepository.save(dbFile);

        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
        } catch (IOException ex) {
            // Best-effort local disk cache; PostgreSQL remains the durable source of truth.
        }
        return new StoredFileResult(relativePath, originalName, normalizedType, bytes.length);
    }

    private void validateMagicBytes(String contentType, byte[] bytes) {
        if (bytes.length < 4) {
            throw new BadRequestException("Invalid or corrupted uploaded file.");
        }
        boolean valid = switch (contentType) {
            case "application/pdf" -> bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F';
            case "image/png" -> (bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G';
            case "image/jpeg" -> (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF;
            case "image/webp" -> bytes.length >= 12
                    && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                    && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
            default -> false;
        };
        if (!valid) {
            throw new BadRequestException("Uploaded file contents do not match declared content type: " + contentType);
        }
    }

    private String sanitizeOriginalFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            return "document";
        }
        String base = Paths.get(filename).getFileName().toString();
        return base.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String extensionForContentType(String contentType) {
        return switch (contentType) {
            case "application/pdf" -> ".pdf";
            case "image/png" -> ".png";
            case "image/jpeg" -> ".jpg";
            case "image/webp" -> ".webp";
            default -> ".bin";
        };
    }

    public record StoredFileResult(
            String fileReference,
            String originalFilename,
            String contentType,
            long fileSizeBytes
    ) {
    }
}
