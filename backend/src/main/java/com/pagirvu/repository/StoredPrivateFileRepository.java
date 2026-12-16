package com.pagirvu.repository;

import com.pagirvu.entity.StoredPrivateFile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StoredPrivateFileRepository extends JpaRepository<StoredPrivateFile, String> {
}
