import UniversalTag from "./tag.jsx";
import { formatBookingStatus } from "../lib/format.js";

// Satu-satunya tempat warna status booking didefinisikan.
const STATUS_TONE = {
  INQUIRY: {},
  PENDING_DP: { warning: true },
  CONFIRMED: { info: true },
  COMPLETED: { success: true },
  CANCELLED: { danger: true },
};

export default function BookingStatusTag({ status, ...props }) {
  return (
    <UniversalTag {...(STATUS_TONE[status] ?? {})} {...props}>
      {formatBookingStatus(status)}
    </UniversalTag>
  );
}

// Penanda untuk DataTable (tampilan card mobile): sel yang berisi komponen ini
// dipindah ke kanan atas card, sama seperti UniversalTag.
BookingStatusTag.isTag = true;
