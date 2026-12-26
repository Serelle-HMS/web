import type { ReactNode } from "react";
import "./BookingTemplate.css";

export function BookingTemplate({ children }: { children: ReactNode }) {
  return (
    <div className="booking-template">
      <div className="booking-template-page">{children}</div>
    </div>
  );
}
