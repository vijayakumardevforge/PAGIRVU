import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Modal } from '../dialogs/Modal';
import {
  AddressCheckBanner,
  LocationPickerMap,
} from './PagirvuMapComponents';

interface AddressMapHelperButtonProps {
  district?: string | null;
  currentAddress: string;
  onApplyAddress: (nextAddress: string) => void;
  defaultCoords?: { latitude?: number | null; longitude?: number | null } | null;
  modalTitle?: string;
}

/**
 * Lightweight button + modal helper for forms that store a text address only
 * (Goods Donations & NGO Requirements), allowing users to fill the address via
 * Chrome current location or an interactive map pin without storing lat/lon on those records.
 */
export const AddressMapHelperButton: React.FC<AddressMapHelperButtonProps> = ({
  district,
  currentAddress,
  onApplyAddress,
  defaultCoords,
  modalTitle,
}) => {
  const { tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const [lat, setLat] = useState<number | null>(defaultCoords?.latitude ?? null);
  const [lon, setLon] = useState<number | null>(defaultCoords?.longitude ?? null);
  const [draftAddress, setDraftAddress] = useState(currentAddress);
  const [detectedDistrict, setDetectedDistrict] = useState<string | null>(null);
  const [addressAutoDetected, setAddressAutoDetected] = useState(false);

  const handleOpen = () => {
    setDraftAddress(currentAddress);
    setDetectedDistrict(null);
    setAddressAutoDetected(false);
    setLat(defaultCoords?.latitude ?? null);
    setLon(defaultCoords?.longitude ?? null);
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-1 rounded-md border border-[#C6E6CC] bg-[#F2FAF5] px-2.5 py-1 text-[11px] font-semibold text-[#176B3C] hover:bg-[#DFF2E3]"
      >
        <MapPin className="h-3 w-3" /> {tr('Use Map / Current Location', 'Map / தற்போதைய இடம் பயன்படுத்து')}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={modalTitle ?? tr('Pick Location on Map', 'Map-ல் இடத்தைத் தேர்ந்தெடுக்கவும்')}
        subtitle={tr(
          'Detect your current location or drop a pin to autofill the address text',
          'தற்போதைய இடத்தைக் கண்டறியவும் அல்லது Map-ல் Pin வைத்து முகவரியை நிரப்பவும்',
        )}
        maxWidth="lg"
      >
        <div className="space-y-4">
          <LocationPickerMap
            district={district}
            latitude={lat}
            longitude={lon}
            onChange={(nextLat, nextLon) => {
              setLat(nextLat);
              setLon(nextLon);
            }}
            currentAddress=""
            onAddressDetected={(addr) => {
              setDraftAddress(addr);
              setAddressAutoDetected(true);
            }}
            onDistrictDetected={(d) => setDetectedDistrict(d)}
            textOnlyHelper
            title={tr('Select Location on Map', 'Map-ல் இடத்தைத் தேர்ந்தெடுக்கவும்')}
            subtitle={tr(
              "Click 'Use Current Location', search a landmark, or tap the map to detect the address.",
              "'Use Current Location' அழுத்தவும், இடத்தைத் தேடவும், அல்லது Map-ல் தட்டவும்.",
            )}
            pinLabel={tr('Selected Address', 'தேர்ந்தெடுத்த இடம்')}
            heightClass="h-64"
          />

          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Detected / Editable Location Address', 'கண்டறியப்பட்ட / திருத்தக்கூடிய முகவரி')}
            </label>
            <input
              type="text"
              value={draftAddress}
              onChange={(e) => setDraftAddress(e.target.value)}
              placeholder={tr(
                "Click 'Use Current Location' or a spot on the map above...",
                "'Use Current Location' அழுத்தவும் அல்லது மேலே உள்ள Map-ல் இடத்தைத் தேர்ந்தெடுக்கவும்...",
              )}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm text-[#182329]"
            />
            <AddressCheckBanner
              visible={addressAutoDetected}
              detectedDistrict={detectedDistrict}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              {tr('Cancel', 'ரத்து செய்')}
            </button>
            <button
              type="button"
              disabled={!draftAddress.trim()}
              onClick={() => {
                onApplyAddress(draftAddress.trim());
                setOpen(false);
              }}
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837] disabled:opacity-50"
            >
              {tr('Use This Address', 'இந்த முகவரியைப் பயன்படுத்து')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
