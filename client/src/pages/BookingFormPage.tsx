import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { ApiError, apiClient } from "../api/client";
import { USE_MOCKS } from "../api/mocks";
import type { Appointment, Profile, SlotInfo, Specialty } from "../api/types";
import { AllergyAlert, Modal } from "../components";
import { BookingDatePicker } from "../components/BookingDatePicker";
import { BookingSelect } from "../components/BookingSelect";
import { useAuth } from "../contexts/AuthContext";
import {
  bookingDates,
  clinicDoctorsQuery,
  specialtiesQuery,
} from "../lib/clinicDoctors";
import { paymentPath } from "../lib/bookingJourney";
import {
  formatServicePrice,
  healthPackagesQuery,
  packagePath,
  type HealthPackage,
} from "../lib/health-packages";
import { supportEmail } from "../lib/homeContact";
import { GENDER_LABELS } from "../lib/labels";
import { normalizeSearchText } from "../lib/normalizeSearchText";
import {
  formatDateVN,
  formatShortDateVN,
  formatTimeSlot,
  formatVND,
} from "../lib/time";
import { BookingTemplate } from "./BookingTemplate";

const BOOKING_FORM_PATH = "/dat-lich/chuyen-khoa";

function ReqStar() {
  return (
    <span className="booking-required-star" aria-hidden="true">
      *
    </span>
  );
}

function resolvePackageSpecialty(
  pkg: HealthPackage,
  specialtyList: Specialty[],
): Specialty | undefined {
  for (const name of pkg.specialties) {
    const normalized = normalizeSearchText(name);
    const exact = specialtyList.find(
      (item) => normalizeSearchText(item.name) === normalized,
    );
    if (exact) return exact;
  }
  const hasNeuroOrJoint = pkg.specialties.some((s) =>
    normalizeSearchText(s).includes("co xuong khop"),
  );
  if (hasNeuroOrJoint) {
    return (
      specialtyList.find((item) =>
        normalizeSearchText(item.name).includes("than kinh"),
      ) ?? specialtyList[0]
    );
  }
  return (
    specialtyList.find((item) =>
      normalizeSearchText(item.name).includes("noi tiet"),
    ) ?? specialtyList[0]
  );
}

export function BookingFormPage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { state } = useLocation();
  const [step, setStep] = useState<1 | 2>(1);
  const [submitError, setSubmitError] = useState("");
  const [consent, setConsent] = useState(state?.consent === true);
  const [policyOpen, setPolicyOpen] = useState(false);
  const consentId = useId();
  const [params, setParams] = useSearchParams();
  const [error, setError] = useState("");
  const packageIdParam = params.get("packageId") ?? "";
  const [bookingMode, setBookingMode] = useState<"specialty" | "package">(
    packageIdParam ? "package" : "specialty",
  );
  const [reason, setReason] = useState(() =>
    typeof state?.reason === "string" ? state.reason : params.get("reason") ?? "",
  );
  const details = useRef<HTMLFormElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [previousPackageId, setPreviousPackageId] = useState(packageIdParam);
  if (previousPackageId !== packageIdParam) {
    setPreviousPackageId(packageIdParam);
    if (packageIdParam) setBookingMode("package");
  }

  const specialtyIdParam = Number(params.get("specialtyId"));
  const doctorIdParam = Number(
    params.get("doctorId") ?? params.get("preferredDoctorId"),
  );
  const followUpFrom = params.get("followUpFrom") ?? "";
  const date = params.get("date") ?? "";
  const timeSlot = params.get("timeSlot") ?? "";
  const insurance = params.get("insurance") ?? "";
  const isPatient = user?.role === "PATIENT";

  const specialties = useQuery(specialtiesQuery);
  const packages = useQuery(healthPackagesQuery);
  const selectedPackage = packages.data?.find(
    (item) => item.slug === packageIdParam,
  );
  const isPackageMode = bookingMode === "package";
  const packagePreviewOnly = isPackageMode && !USE_MOCKS;

  // In package mode, the clinic coordinates a multi-specialty screening team rather than asking patients to pick 1 doctor.
  const specialty = isPackageMode
    ? selectedPackage && specialties.data?.length
      ? resolvePackageSpecialty(selectedPackage, specialties.data)
      : undefined
    : specialties.data?.find((item) => item.id === specialtyIdParam);

  const doctors = useQuery({
    ...clinicDoctorsQuery(specialty?.id ?? 0),
    enabled: Boolean(specialty),
  });
  const doctor = isPackageMode
    ? doctors.data?.[0]
    : doctors.data?.find((item) => item.id === doctorIdParam);
  const effectiveDoctorId = doctor?.id ?? 0;

  const dates = [...bookingDates().values()].filter((day) => day.selectable);
  const selectedDate = dates.find((item) => item.date === date);
  const lastOpenDate = dates.length ? dates[dates.length - 1].date : "";
  const isBeyondBookingWindow = Boolean(date && lastOpenDate && date > lastOpenDate);
  const slots = useQuery({
    queryKey: ["doctors", effectiveDoctorId, "slots", date, user?.id],
    queryFn: ({ signal }) =>
      apiClient.get<SlotInfo[]>(
        "/api/doctors/" +
          effectiveDoctorId +
          "/slots?date=" +
          encodeURIComponent(date),
        { signal, skipAuthRedirect: true },
      ),
    enabled: isPatient && !packagePreviewOnly && Boolean(doctor && selectedDate),
  });
  const openSlots = slots.data?.filter(
    (item) =>
      item.remaining > 0 &&
      (item.state === "AVAILABLE" || item.state === "ALMOST_FULL"),
  );
  const profile = useQuery({
    queryKey: ["me", "profile"],
    queryFn: ({ signal }) =>
      apiClient.get<{ profile: Profile | null }>("/api/me/profile", { signal }),
    enabled: isPatient,
  });
  const patient = profile.data?.profile;
  const address = [patient?.street, patient?.ward, patient?.provinceName]
    .filter(Boolean)
    .join(", ");
  const profileReady = Boolean(
    patient?.fullName?.trim() &&
      patient.email &&
      patient.phone &&
      patient.dateOfBirth &&
      patient.gender,
  );
  const returnTo =
    BOOKING_FORM_PATH + (params.size ? "?" + params.toString() : "");
  const returnState = {
    from: {
      pathname: BOOKING_FORM_PATH,
      search: params.size ? "?" + params.toString() : "",
    },
  };
  const needsLogin = !user && !isLoading && Boolean(selectedDate && doctor);
  const supportHref = "mailto:" + supportEmail;

  function change(patch: Record<string, string>) {
    setError("");
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([key, value]) => {
          if (value) next.set(key, value);
          else next.delete(key);
        });
        if (Object.hasOwn(patch, "doctorId")) next.delete("preferredDoctorId");
        return next;
      },
      { replace: true },
    );
  }

  function switchMode(nextMode: "specialty" | "package") {
    setBookingMode(nextMode);
    if (nextMode === "specialty" && packageIdParam) {
      change({ packageId: "", date: "", timeSlot: "" });
    } else if (nextMode === "package") {
      change({ specialtyId: "", doctorId: "", date: "", timeSlot: "" });
    }
  }

  function selectPackage(slug: string) {
    change({
      packageId: slug,
      specialtyId: "",
      doctorId: "",
      date: "",
      timeSlot: "",
    });
  }

  const createAppointment = useMutation({
    mutationFn: () => {
      if (packagePreviewOnly) {
        throw new ApiError(409, "NOT_ACCEPTING", "Gói khám chưa hỗ trợ đặt trực tuyến.");
      }
      return apiClient.post<Appointment>("/api/appointments", {
        doctorId: effectiveDoctorId,
        date,
        timeSlot,
        hasInsurance: insurance === "yes",
        ...(isPackageMode && selectedPackage
          ? { packageSlug: selectedPackage.slug }
          : {}),
      });
    },
    onSuccess: (appointment) => {
      void queryClient.invalidateQueries({ queryKey: ["appointments", "list"] });
      void queryClient.invalidateQueries({
        queryKey: ["doctors", effectiveDoctorId, "slots", date],
      });
      navigate(paymentPath(appointment.id));
    },
    onError: (err) => {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : "Không thể hoàn tất đặt lịch. Vui lòng thử lại.",
      );
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !isPatient ||
      !profileReady ||
      !consent ||
      (isPackageMode && !selectedPackage) ||
      !specialty ||
      !doctor ||
      !selectedDate ||
      !openSlots?.some((slot) => slot.timeSlot === timeSlot) ||
      !["yes", "no"].includes(insurance)
    ) {
      setError(
        "Kiểm tra hồ sơ, dịch vụ khám, ngày giờ còn trống và lựa chọn bảo hiểm trước khi tiếp tục.",
      );
      return;
    }
    setError("");
    setSubmitError("");
    setStep(2);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const selectedSlot = openSlots?.find((slot) => slot.timeSlot === timeSlot);
  const unavailable = [specialties, doctors, slots].some(
    (query) => query.isError,
  );
  const estimatedFee =
    isPackageMode && selectedPackage
      ? selectedPackage.price != null
        ? formatServicePrice(selectedPackage.price)
        : "Liên hệ tư vấn"
      : (doctor?.price ?? specialty?.price) !== undefined
        ? formatVND(doctor?.price ?? specialty!.price)
        : undefined;

  if (packagePreviewOnly) {
    return (
      <BookingTemplate>
        <div className="booking-template-workspace">
          <section className="booking-template-form" aria-labelledby="package-booking-title">
            <h1 id="package-booking-title">Đặt lịch gói khám</h1>
            <p>Gói khám chưa hỗ trợ đặt trực tuyến.</p>
            <button
              type="button"
              className="booking-template-primary"
              onClick={() => switchMode("specialty")}
            >
              Đặt lịch khám chuyên khoa
            </button>
          </section>
        </div>
      </BookingTemplate>
    );
  }

  return (
    <BookingTemplate>
      <header className="booking-template-hero">
        <img
          src={
            isPackageMode && selectedPackage
              ? selectedPackage.photo
              : "/images/packages/consultation-hero.webp"
          }
          alt=""
        />
        <div className="booking-template-hero-inner">
          <h1>{isPackageMode ? "Đặt lịch gói khám" : "Đặt lịch khám"}</h1>
          <p className="booking-template-hero-sub">
            {isPackageMode && selectedPackage
              ? `${selectedPackage.name} — đặt lịch tiếp nhận gói khám theo khung giờ thuận tiện trong hai bước.`
              : "Chọn chuyên khoa, bác sĩ và khung giờ phù hợp — xác nhận lịch hẹn trong hai bước."}
          </p>
        </div>
      </header>

      <div ref={workspaceRef} className="booking-template-workspace">
        {step === 2 ? (
          <div className="booking-template-form booking-confirm-card">
            <nav aria-label="Tiến trình đặt khám">
              <ol className="booking-template-progress">
                <li className="booking-step-complete">
                  <b aria-hidden="true">✓</b> Thông tin lịch khám
                </li>
                <li aria-current="step">
                  <b aria-hidden="true">2</b> Xác nhận &amp; thanh toán
                </li>
              </ol>
            </nav>

            <section className="booking-template-section">
              <div className="booking-template-section-head">
                <h2>Thông tin người khám</h2>
                <button
                  type="button"
                  className="booking-confirm-edit"
                  onClick={() => setStep(1)}
                >
                  Chỉnh sửa
                </button>
              </div>
              <dl className="booking-confirm-kv">
                <div>
                  <dt>Họ và tên</dt>
                  <dd>{patient?.fullName}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{patient?.email}</dd>
                </div>
                <div>
                  <dt>Số điện thoại</dt>
                  <dd>{patient?.phone}</dd>
                </div>
                <div>
                  <dt>Bảo hiểm y tế</dt>
                  <dd>
                    {insurance === "yes" ? "Có thẻ BHYT" : "Không có thẻ BHYT"}
                  </dd>
                </div>
              </dl>
              {patient &&
                (patient.allergyStatus === "HAS" ||
                  patient.allergyStatus === "UNDECLARED") && (
                  <div className="mt-4">
                    <AllergyAlert
                      status={patient.allergyStatus}
                      note={patient.allergyNote}
                    />
                  </div>
                )}
            </section>

            <section className="booking-template-section">
              <div className="booking-template-section-head">
                <h2>Chi tiết lịch hẹn</h2>
                <button
                  type="button"
                  className="booking-confirm-edit"
                  onClick={() => setStep(1)}
                >
                  Chỉnh sửa
                </button>
              </div>
              <dl className="booking-confirm-kv">
                {isPackageMode && selectedPackage ? (
                  <>
                    <div className="booking-template-wide">
                      <dt>Gói khám sức khỏe</dt>
                      <dd>{selectedPackage.name}</dd>
                    </div>
                    <div>
                      <dt>Điều phối chuyên khoa</dt>
                      <dd>{selectedPackage.specialties.join(", ")}</dd>
                    </div>
                    <div>
                      <dt>Đội ngũ thực hiện</dt>
                      <dd>Bác sĩ &amp; kỹ thuật viên phân công theo gói</dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <dt>Chuyên khoa</dt>
                      <dd>{specialty?.name}</dd>
                    </div>
                    <div>
                      <dt>Bác sĩ</dt>
                      <dd>
                        {doctor?.title} {doctor?.fullName}
                      </dd>
                    </div>
                  </>
                )}
                <div>
                  <dt>Ngày khám</dt>
                  <dd>{selectedDate ? formatDateVN(selectedDate.date) : ""}</dd>
                </div>
                <div>
                  <dt>Khung giờ</dt>
                  <dd>
                    {selectedSlot ? formatTimeSlot(selectedSlot.timeSlot) : ""}
                  </dd>
                </div>
                {estimatedFee && (
                  <div>
                    <dt>
                      {isPackageMode ? "Giá gói dự kiến" : "Phí khám dự kiến"}
                    </dt>
                    <dd>{estimatedFee}</dd>
                  </div>
                )}
                {reason.trim() && (
                  <div className="booking-template-wide">
                    <dt>Lý do thăm khám</dt>
                    <dd>{reason.trim()}</dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="booking-template-section">
              <h2>Phương thức thanh toán</h2>
              <div className="booking-confirm-methods">
                <div className="booking-confirm-method" data-selected="true">
                  <div>
                    <strong>Thanh toán trực tuyến</strong>
                    <span>
                      Sau khi xác nhận lịch hẹn, bạn sẽ chuyển sang bước quét mã
                      QR hoặc chọn ví điện tử (có thể chọn thanh toán sau từ
                      trang thanh toán).
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {submitError && (
              <p role="alert" className="booking-template-error mb-4">
                {submitError}
              </p>
            )}

            <div className="booking-template-actions">
              <button
                type="button"
                className="booking-confirm-back"
                onClick={() => setStep(1)}
                disabled={createAppointment.isPending}
              >
                ← Quay lại
              </button>
              <button
                type="button"
                className="booking-template-primary"
                disabled={createAppointment.isPending}
                onClick={() => createAppointment.mutate()}
              >
                {createAppointment.isPending
                  ? "Đang xác nhận…"
                  : "Xác nhận & đặt lịch →"}
              </button>
            </div>
          </div>
        ) : (
          <form
            ref={details}
            onSubmit={handleSubmit}
            className="booking-template-form"
          >
            <nav aria-label="Tiến trình đặt khám">
              <ol className="booking-template-progress">
                <li aria-current="step">
                  <b aria-hidden="true">1</b> Thông tin lịch khám
                </li>
                <li>
                  <b aria-hidden="true">2</b> Xác nhận &amp; thanh toán
                </li>
              </ol>
            </nav>
            <section
              className="booking-template-section"
              aria-labelledby="booking-person"
            >
              <div className="booking-template-section-head">
                <h2 id="booking-person">Thông tin người khám</h2>
                {isPatient ? (
                  <Link to="/ho-so" state={{ returnTo }}>
                    Cập nhật hồ sơ
                  </Link>
                ) : (
                  <span className="booking-template-required-legend">
                    <ReqStar /> Bắt buộc
                  </span>
                )}
              </div>

              <div className="booking-template-fields">
                <label>
                  <span>
                    Họ và tên <ReqStar />
                  </span>
                  <input
                    readOnly
                    value={patient?.fullName ?? ""}
                    placeholder="Họ tên trong hồ sơ"
                  />
                </label>
                <label>
                  CCCD / CMND
                  <input disabled placeholder="Chưa hỗ trợ trực tuyến" />
                </label>
                <label>
                  <span>
                    Email <ReqStar />
                  </span>
                  <input
                    readOnly
                    type="email"
                    value={patient?.email ?? ""}
                    placeholder="Email trong hồ sơ"
                  />
                </label>
                <label>
                  <span>
                    Số điện thoại <ReqStar />
                  </span>
                  <input
                    readOnly
                    type="tel"
                    value={patient?.phone ?? ""}
                    placeholder="Số điện thoại trong hồ sơ"
                  />
                </label>
                <label>
                  <span>
                    Ngày sinh <ReqStar />
                  </span>
                  <input
                    readOnly
                    value={
                      patient?.dateOfBirth
                        ? formatShortDateVN(patient.dateOfBirth)
                        : ""
                    }
                    placeholder="Ngày/tháng/năm"
                  />
                </label>
                <fieldset>
                  <legend>
                    Giới tính <ReqStar />
                  </legend>
                  <div className="booking-template-radios">
                    {Object.entries(GENDER_LABELS).map(([value, label]) => (
                      <label key={value}>
                        <input
                          disabled
                          type="radio"
                          checked={patient?.gender === value}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="booking-template-wide">
                  Địa chỉ
                  <span className="booking-template-address">
                    {address || "Địa chỉ trong hồ sơ"}
                  </span>
                </label>
              </div>

              {patient && (
                <div className="booking-person-allergy">
                  <div className="booking-person-allergy__head">
                    <span>Tiền sử dị ứng thuốc &amp; thực phẩm</span>
                    <Link to="/ho-so" state={{ returnTo }}>
                      Cập nhật dị ứng →
                    </Link>
                  </div>
                  <AllergyAlert
                    status={patient.allergyStatus}
                    note={patient.allergyNote}
                    compact={patient.allergyStatus !== "HAS"}
                  />
                </div>
              )}

              {!user && !isLoading && (
                <p className="booking-template-note">
                  Đăng nhập để điền thông tin từ hồ sơ. Bạn có thể chọn lịch
                  trước.
                </p>
              )}
              {isPatient && profile.isLoading && (
                <p role="status" className="booking-template-note">
                  Đang tải hồ sơ…
                </p>
              )}
              {isPatient && !profile.isLoading && !profileReady && (
                <p role="alert" className="booking-template-error">
                  {profile.isError
                    ? "Chưa tải được hồ sơ bệnh nhân. "
                    : "Hồ sơ cần có họ tên, email, số điện thoại, ngày sinh và giới tính. "}
                  <Link to="/ho-so" state={{ returnTo }}>
                    Xem hồ sơ
                  </Link>
                </p>
              )}
            </section>

            <section
              className="booking-template-section"
              aria-labelledby="booking-visit"
            >
              <h2 id="booking-visit">Thông tin buổi khám</h2>

              {followUpFrom && !isPackageMode && specialty && doctor && (
                <div className="mb-4 rounded-xl border border-[#bde0e6] bg-[#eef8f9] px-4 py-3 text-[13.5px] leading-relaxed text-brand-ink">
                  <div>
                    <strong>
                      Đặt lịch tái khám theo lượt khám SL-
                      {String(followUpFrom).padStart(5, "0")}
                    </strong>{" "}
                    — Đã chọn sẵn bác sĩ phụ trách:{" "}
                    <strong>
                      {doctor.title} {doctor.fullName}
                    </strong>{" "}
                    (Chuyên khoa {specialty.name}).
                  </div>
                  {selectedDate ? (
                    <p className="mt-1 mb-0 text-[13px]">
                      Ngày hẹn dự kiến <strong>{formatDateVN(selectedDate.date)}</strong> đã được
                      điền sẵn — vui lòng chọn khung giờ phù hợp bên dưới.
                    </p>
                  ) : isBeyondBookingWindow ? (
                    <p className="mt-1 mb-0 text-[13px]">
                      Ngày hẹn dự kiến ({formatDateVN(date)}) nằm ngoài khung mở đặt 30 ngày tới
                      (hiện mở đến {formatDateVN(lastOpenDate)}). Bạn có thể chọn ngày sớm hơn bên
                      dưới hoặc quay lại đặt gần ngày hẹn.
                    </p>
                  ) : (
                    <p className="mt-1 mb-0 text-[13px]">
                      Vui lòng chọn ngày khám và khung giờ phù hợp bên dưới.
                    </p>
                  )}
                </div>
              )}

              <div
                className="booking-mode-tabs"
                role="group"
                aria-label="Hình thức đặt khám"
              >
                <button
                  type="button"
                  className="booking-mode-tab"
                  aria-pressed={!isPackageMode}
                  onClick={() => switchMode("specialty")}
                >
                  Khám chuyên khoa
                </button>
                <button
                  type="button"
                  className="booking-mode-tab"
                  aria-pressed={isPackageMode}
                  onClick={() => switchMode("package")}
                >
                  Đặt gói khám sức khỏe
                </button>
              </div>

              <div className="booking-template-fields">
                {isPackageMode ? (
                  <>
                    <div className="booking-field booking-template-wide">
                      <span className="booking-field__label">
                        Gói khám sức khỏe <ReqStar />
                      </span>
                      <BookingSelect
                        ariaLabel="Gói khám sức khỏe"
                        value={selectedPackage?.slug ?? ""}
                        placeholder={
                          packages.isLoading
                            ? "Đang tải gói khám…"
                            : "Chọn gói khám sức khỏe"
                        }
                        disabled={!packages.data?.length}
                        options={(packages.data ?? []).map((item) => ({
                          value: item.slug,
                          label: item.price
                            ? `${item.name} (${formatServicePrice(item.price)})`
                            : item.name,
                        }))}
                        onChange={selectPackage}
                      />
                    </div>
                    {selectedPackage && (
                      <div className="booking-package-coord">
                        <strong>Điều phối đa chuyên khoa theo gói</strong>
                        Gồm {selectedPackage.items.length} hạng mục thực hiện qua{" "}
                        {selectedPackage.specialties.join(", ")}. Bác sĩ và đội
                        ngũ kỹ thuật viên sẽ được phòng khám bố trí theo khung
                        giờ bạn chọn.
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="booking-field">
                      <span className="booking-field__label">
                        Chuyên khoa <ReqStar />
                      </span>
                      <BookingSelect
                        ariaLabel="Chuyên khoa"
                        value={specialty ? String(specialty.id) : ""}
                        placeholder={
                          specialties.isLoading
                            ? "Đang tải chuyên khoa…"
                            : "Chọn chuyên khoa"
                        }
                        disabled={!specialties.data?.length}
                        options={(specialties.data ?? []).map((item) => ({
                          value: String(item.id),
                          label: item.name,
                        }))}
                        onChange={(val) =>
                          change({
                            specialtyId: val,
                            doctorId: "",
                            followUpFrom: "",
                            date: "",
                            timeSlot: "",
                          })
                        }
                      />
                    </div>
                    <div className="booking-field">
                      <span className="booking-field__label">
                        Bác sĩ <ReqStar />
                      </span>
                      <BookingSelect
                        ariaLabel="Bác sĩ"
                        value={doctor ? String(doctor.id) : ""}
                        placeholder={
                          doctors.isLoading
                            ? "Đang tải bác sĩ…"
                            : doctors.data && !doctors.data.length
                              ? "Chưa có bác sĩ"
                              : "Chọn bác sĩ"
                        }
                        disabled={!doctors.data?.length}
                        options={(doctors.data ?? []).map((item) => ({
                          value: String(item.id),
                          label: `${item.title} ${item.fullName}`,
                        }))}
                        onChange={(val) =>
                          change({
                            doctorId: val,
                            date: "",
                            timeSlot: "",
                          })
                        }
                      />
                    </div>
                  </>
                )}

                <div className="booking-field">
                  <span className="booking-field__label">
                    Ngày khám <ReqStar />
                  </span>
                  <BookingDatePicker
                    value={selectedDate?.date ?? ""}
                    selectableDates={dates.map((item) => item.date)}
                    disabled={!doctor || !dates.length}
                    placeholder={
                      !dates.length
                        ? "Chưa có ngày trống"
                        : isPackageMode && !selectedPackage
                          ? "Chọn gói khám trước"
                          : "Chọn ngày khám"
                    }
                    onChange={(val) => change({ date: val, timeSlot: "" })}
                  />
                </div>
                <fieldset>
                  <legend>
                    Khung giờ <ReqStar />
                  </legend>
                  {slots.data?.length ? (
                    <div className="booking-template-choices">
                      {slots.data.map((item) => {
                        const available = openSlots?.includes(item);
                        return (
                          <button
                            key={item.timeSlot}
                            type="button"
                            disabled={!available}
                            aria-pressed={Boolean(
                              available && timeSlot === item.timeSlot,
                            )}
                            onClick={() => change({ timeSlot: item.timeSlot })}
                          >
                            {formatTimeSlot(item.timeSlot)}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="booking-template-note" role="status">
                      {slots.isLoading
                        ? "Đang tải khung giờ…"
                        : needsLogin
                          ? "Đăng nhập để xem lịch trống."
                          : selectedDate
                            ? "Chưa có khung giờ cho ngày này."
                            : isPackageMode
                              ? "Chọn gói khám và ngày khám để xem khung giờ tiếp nhận."
                              : "Chọn bác sĩ và ngày khám để xem khung giờ."}
                    </p>
                  )}
                </fieldset>
                <label className="booking-template-wide">
                  {selectedPackage
                    ? "Ghi chú thêm cho buổi khám gói"
                    : "Lý do thăm khám"}
                  <textarea
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder={
                      selectedPackage
                        ? `Ví dụ: Lưu ý nhịn ăn trước xét nghiệm ${selectedPackage.name}`
                        : "Mô tả ngắn vấn đề sức khỏe hoặc mục đích khám"
                    }
                  />
                </label>
              </div>

              <fieldset className="booking-template-insurance">
                <legend>
                  Bạn có bảo hiểm y tế hoặc bảo hiểm sức khỏe không? <ReqStar />
                </legend>
                <div className="booking-template-radios">
                  <label>
                    <input
                      required
                      type="radio"
                      name="insurance"
                      value="yes"
                      checked={insurance === "yes"}
                      onChange={() => change({ insurance: "yes" })}
                    />
                    Có
                  </label>
                  <label>
                    <input
                      required
                      type="radio"
                      name="insurance"
                      value="no"
                      checked={insurance === "no"}
                      onChange={() => change({ insurance: "no" })}
                    />
                    Không
                  </label>
                </div>
              </fieldset>
              {unavailable && !needsLogin && (
                <p role="alert" className="booking-template-error">
                  Chưa tải được dữ liệu đặt khám. Vui lòng tải lại trang hoặc{" "}
                  <a href={supportHref}>liên hệ phòng khám</a>.
                </p>
              )}
            </section>

            <div className="booking-template-actions">
              {isPatient ? (
                <>
                  <div>
                    <div className="booking-template-consent">
                      <input
                        id={consentId}
                        name="consent"
                        type="checkbox"
                        required
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                      />
                      <span>
                        <label htmlFor={consentId} className="cursor-pointer">
                          Tôi đồng ý với
                        </label>{" "}
                        <button
                          type="button"
                          className="booking-consent-link"
                          onClick={() => setPolicyOpen(true)}
                        >
                          chính sách bảo mật thông tin
                        </button>
                        . <ReqStar />
                      </span>
                    </div>
                    {error && (
                      <p role="alert" className="booking-template-error">
                        {error}
                      </p>
                    )}
                  </div>
                  <button
                    className="booking-template-primary"
                    disabled={
                      !profileReady ||
                      (isPackageMode && !selectedPackage) ||
                      !selectedSlot ||
                      !consent ||
                      !["yes", "no"].includes(insurance)
                    }
                  >
                    Tiếp tục xác nhận
                  </button>
                </>
              ) : user ? (
                <p className="booking-template-note">
                  Bạn cần tài khoản bệnh nhân để đặt khám.
                </p>
              ) : (
                <Link
                  to="/dang-nhap"
                  state={returnState}
                  className="booking-template-primary"
                >
                  Đăng nhập để tiếp tục
                </Link>
              )}
            </div>
          </form>
        )}

        <aside
          className="booking-template-aside"
          aria-label="Tóm tắt lịch hẹn và hướng dẫn"
        >
          <section className="booking-template-summary-card">
            <h2>Tóm tắt lịch hẹn</h2>
            {isPackageMode && selectedPackage && (
              <div className="booking-package-preview">
                <span className="booking-package-preview__eyebrow">
                  Gói khám sức khỏe
                </span>
                <strong>{selectedPackage.name}</strong>
                <span>
                  {selectedPackage.items.length} hạng mục ·{" "}
                  {selectedPackage.audience}
                </span>
                <Link to={packagePath(selectedPackage.slug)}>
                  Xem chi tiết gói
                </Link>
              </div>
            )}
            {!isPackageMode && doctor && (
              <div className="booking-template-doctor-preview">
                {doctor.avatarUrl && (
                  <img src={doctor.avatarUrl} alt="" loading="lazy" />
                )}
                <div>
                  <strong>
                    {doctor.title} {doctor.fullName}
                  </strong>
                  <span>{specialty?.name}</span>
                </div>
              </div>
            )}
            <dl className="booking-template-summary-list">
              {isPackageMode ? (
                <>
                  <div>
                    <dt>Gói khám</dt>
                    <dd>{selectedPackage?.name ?? "Chưa chọn"}</dd>
                  </div>
                  <div>
                    <dt>Điều phối khám</dt>
                    <dd>
                      {selectedPackage
                        ? selectedPackage.specialties.join(", ")
                        : "Đa chuyên khoa"}
                    </dd>
                  </div>
                  <div>
                    <dt>Đội ngũ thực hiện</dt>
                    <dd>Phân công theo gói</dd>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <dt>Chuyên khoa</dt>
                    <dd>{specialty?.name ?? "Chưa chọn"}</dd>
                  </div>
                  <div>
                    <dt>Bác sĩ</dt>
                    <dd>
                      {doctor
                        ? `${doctor.title} ${doctor.fullName}`
                        : "Chưa chọn"}
                    </dd>
                  </div>
                </>
              )}
              <div>
                <dt>Ngày khám</dt>
                <dd>
                  {selectedDate
                    ? formatDateVN(selectedDate.date)
                    : "Chưa chọn"}
                </dd>
              </div>
              <div>
                <dt>Khung giờ</dt>
                <dd>
                  {selectedSlot
                    ? formatTimeSlot(selectedSlot.timeSlot)
                    : "Chưa chọn"}
                </dd>
              </div>
              {estimatedFee && (
                <div className="booking-template-summary-fee">
                  <dt>
                    {isPackageMode ? "Giá gói khám" : "Phí khám dự kiến"}
                  </dt>
                  <dd>{estimatedFee}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="booking-template-help-card">
            <h2>Lưu ý &amp; Hỗ trợ</h2>
            <ul>
              <li>
                <strong>Giờ tiếp nhận ngoại trú</strong>
                <span>
                  Thứ 2 – Thứ 6 · Sáng 07:00 – 11:00, Chiều 13:00 – 17:00.
                </span>
              </li>
              <li>
                <strong>Đổi hoặc hủy lịch hẹn</strong>
                <span>
                  Có thể hủy phiếu trước giờ khám trong mục Lịch hẹn và hoàn phí
                  100%.
                </span>
              </li>
              <li>
                <strong>Hỗ trợ đặt lịch</strong>
                <span>
                  Liên hệ <a href={supportHref}>{supportEmail}</a> khi cần tư
                  vấn chọn khoa.
                </span>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <Modal
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        title="Chính sách bảo mật thông tin"
        maxWidthClass="max-w-[640px]"
        actions={
          <>
            <button
              type="button"
              className="booking-button booking-button--secondary"
              onClick={() => setPolicyOpen(false)}
            >
              Đóng
            </button>
            <button
              type="button"
              className="booking-button"
              onClick={() => {
                setConsent(true);
                setPolicyOpen(false);
              }}
            >
              Đồng ý và áp dụng
            </button>
          </>
        }
      >
        <div className="space-y-4 text-body-14 leading-relaxed text-ink-secondary">
          <p>
            Phòng khám Đa khoa SERELLE cam kết bảo vệ dữ liệu cá nhân và thông tin sức khỏe của người
            bệnh theo quy định của Luật Khám bệnh, chữa bệnh và Nghị định 13/2023/NĐ-CP.
          </p>
          <div className="space-y-1.5 rounded-lg border border-line bg-paper p-3.5">
            <h3 className="text-body-14-semibold text-ink">1. Phạm vi và mục đích sử dụng</h3>
            <p>
              Thông tin hành chính, lý do khám và tiền sử dị ứng chỉ được dùng để tiếp nhận lịch hẹn,
              cấp phiếu khám điện tử và hỗ trợ bác sĩ sàng lọc an toàn trước khi thăm khám, kê đơn.
            </p>
          </div>
          <div className="space-y-1.5 rounded-lg border border-line bg-paper p-3.5">
            <h3 className="text-body-14-semibold text-ink">2. Phân quyền truy cập hồ sơ</h3>
            <p>
              Chỉ bạn và bác sĩ phụ trách chuyên môn mới có quyền xem nội dung lâm sàng (chẩn đoán,
              kết quả xét nghiệm, đơn thuốc). Bộ phận quản trị vận hành chỉ theo dõi trạng thái phiếu
              hẹn và hóa đơn, không đọc chi tiết bệnh án.
            </p>
          </div>
          <div className="space-y-1.5 rounded-lg border border-line bg-paper p-3.5">
            <h3 className="text-body-14-semibold text-ink">3. Quyền của người bệnh</h3>
            <p>
              Bạn có thể xem lại, chỉnh sửa thông tin cá nhân bất cứ lúc nào tại mục Hồ sơ cá nhân
              hoặc liên hệ <strong className="text-ink">{supportEmail}</strong> khi cần hỗ trợ về dữ
              liệu.
            </p>
          </div>
        </div>
      </Modal>
    </BookingTemplate>
  );
}
