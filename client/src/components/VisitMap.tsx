import { MapPin, X } from 'lucide-react';
import { useRef, useState } from 'react';

const UIT_NAME = 'Trường Đại học Công nghệ Thông tin – ĐHQG-HCM';
const UIT_ADDRESS = 'Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh';
// This is the map published at https://www.uit.edu.vn/bai-viet/lien-he.
const UIT_MAP =
  'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3918.230621759576!2d106.80355899999999!3d10.870055999999998!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0xafa66f9c8be3c91!2sThe+University+of+Information+Technology%2C+Vietnam+National+University+-+Ho+Chi+Minh+City!5e0!3m2!1sen!2svn!4v1402365275219';
const UIT_DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `${UIT_NAME}, ${UIT_ADDRESS}`,
)}`;

export function VisitMap() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [showMap, setShowMap] = useState(false);

  function openMap() {
    dialogRef.current?.showModal();
    setShowMap(true);
  }

  return (
    <>
      <span>{UIT_ADDRESS}</span>
      <button
        type="button"
        className="home-visit__map-trigger"
        onClick={openMap}
        aria-haspopup="dialog"
      >
        Xem bản đồ
      </button>
      <dialog
        ref={dialogRef}
        className="home-visit-map"
        aria-labelledby="home-visit-map-title"
        aria-describedby="home-visit-map-reference"
        onClose={() => setShowMap(false)}
      >
        <div className="home-visit-map__header">
          <div>
            <h2 id="home-visit-map-title">Vị trí trên Google Maps</h2>
            <p id="home-visit-map-reference">Mốc tham chiếu của đồ án · {UIT_NAME}</p>
          </div>
          <form method="dialog">
            <button type="submit" aria-label="Đóng bản đồ" className="home-visit-map__close">
              <X size={19} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="home-visit-map__frame">
          {showMap && (
            <iframe
              title="Bản đồ Google Maps của Trường Đại học Công nghệ Thông tin"
              src={UIT_MAP}
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          )}
        </div>
        <div className="home-visit-map__footer">
          <p>{UIT_ADDRESS}</p>
          <a href={UIT_DIRECTIONS} target="_blank" rel="noreferrer">
            <MapPin size={17} strokeWidth={1.75} aria-hidden="true" />
            Chỉ đường đến UIT
          </a>
        </div>
      </dialog>
    </>
  );
}
