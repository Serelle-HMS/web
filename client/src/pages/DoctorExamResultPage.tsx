import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ChangeEvent, type DragEvent, type FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type {
  DoctorAppointmentDetail,
  ExamImage,
  ExamResult,
  PrescriptionMedication,
} from '../api/types';
import { AllergyAlert, Button, DateField, Input, useToast } from '../components';
import { FOLLOW_UP_MAX_DAYS, MAX_IMAGES_PER_VISIT, MAX_IMAGE_SIZE_BYTES } from '../lib/rules';
import { addDays, formatDateVN, formatShortDateVN, formatTimeSlot, isWeekday } from '../lib/time';

function message(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : 'Không thể lưu dữ liệu. Vui lòng kiểm tra kết nối và thử lại.';
}

function ResultForm({
  appointment,
  initial,
}: {
  appointment: DoctorAppointmentDetail;
  initial: ExamResult;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [resultText, setResultText] = useState(initial.resultText);
  const [labResults, setLabResults] = useState(initial.labResults ?? '');
  const [followUpDate, setFollowUpDate] = useState(initial.followUpDate ?? '');
  const [prescription, setPrescription] = useState<PrescriptionMedication[]>(
    initial.prescription.map(({ name, dosage, instructions }) => ({ name, dosage, instructions })),
  );
  const [existingImages, setExistingImages] = useState(initial.images);
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [partialSaveError, setPartialSaveError] = useState<string | null>(null);
  const [uploadUnconfirmed, setUploadUnconfirmed] = useState(false);
  const [deletionUnconfirmed, setDeletionUnconfirmed] = useState(false);
  const visibleImages = existingImages.filter((item) => !deletedIds.includes(item.id));
  const save = useMutation({
    mutationFn: async () => {
      // Upload and result saving precede deletion, so a failed save cannot remove existing images.
      if (files.length) {
        const body = new FormData();
        files.forEach((file) => body.append('images', file));
        try {
          const uploaded = await apiClient.post<ExamImage[]>(
            `/api/doctor/appointments/${appointment.id}/images`,
            body,
          );
          setExistingImages((items) => [...items, ...uploaded]);
          setFiles([]);
        } catch (error) {
          // Only FILE_INVALID is guaranteed to be rejected before the server saves files.
          if (!(error instanceof ApiError && error.code === 'FILE_INVALID')) {
            setUploadUnconfirmed(true);
          }
          throw error;
        }
      }
      const result = await apiClient.put<ExamResult>(
        `/api/doctor/appointments/${appointment.id}/exam-result`,
        {
          resultText: resultText.trim(),
          labResults: labResults.trim() || null,
          followUpDate: followUpDate || null,
          prescription: prescription.map((item) => ({
            name: item.name.trim(),
            dosage: item.dosage.trim(),
            instructions: item.instructions.trim(),
          })),
        },
      );
      for (const imageId of deletedIds) {
        try {
          await apiClient.delete(`/api/doctor/appointments/${appointment.id}/images/${imageId}`);
          setExistingImages((items) => items.filter((item) => item.id !== imageId));
          setDeletedIds((items) => items.filter((id) => id !== imageId));
        } catch (error) {
          // DELETE can succeed on the server even if its response is lost.
          try {
            const current = await apiClient.get<ExamResult>(
              `/api/doctor/appointments/${appointment.id}/exam-result`,
            );
            if (!current.images.some((image) => image.id === imageId)) {
              setExistingImages(current.images);
              setDeletedIds((items) => items.filter((id) => id !== imageId));
              setDeletionUnconfirmed(true);
              return {
                result,
                deletionError:
                  'Ảnh không còn trong hồ sơ nhưng máy chủ báo lỗi khi xóa; cần kiểm tra tệp lưu trữ.',
              };
            }
          } catch {
            // Keep the original error when the server state cannot be confirmed.
          }
          return { result, deletionError: message(error) };
        }
      }
      return { result, deletionError: null };
    },
    onSuccess: ({ result, deletionError }) => {
      queryClient.setQueryData(['doctor', 'exam-result', appointment.id], result);
      void queryClient.invalidateQueries({ queryKey: ['doctor', 'exam-result', appointment.id] });
      void queryClient.invalidateQueries({ queryKey: ['doctor', 'appointments'] });
      if (deletionError) {
        setPartialSaveError(`Đã lưu kết quả, nhưng chưa xóa được một số ảnh: ${deletionError}`);
        showToast({ tone: 'error', title: 'Đã lưu kết quả nhưng chưa xóa được ảnh' });
        return;
      }
      setPartialSaveError(null);
      showToast({
        tone: 'success',
        title: 'Đã lưu kết quả khám',
        action: { label: 'Về lịch hôm nay', onClick: () => void navigate('/bac-si/lich-hen') },
      });
      void navigate('/bac-si/lich-hen');
    },
    onError: (error) => {
      if (error instanceof ApiError && error.fields) setErrors(error.fields);
      if (error instanceof ApiError && error.code === 'FILE_INVALID')
        setErrors((old) => ({ ...old, images: error.message }));
      showToast({ tone: 'error', title: message(error) });
    },
  });
  function addFiles(incoming: File[]) {
    if (visibleImages.length + files.length + incoming.length > MAX_IMAGES_PER_VISIT) {
      setErrors((old) => ({
        ...old,
        images: `Mỗi lượt khám chỉ được tải tối đa ${MAX_IMAGES_PER_VISIT} ảnh.`,
      }));
      return;
    }
    if (
      incoming.some(
        (file) =>
          file.type !== 'image/jpeg' ||
          !/\.jpe?g$/i.test(file.name) ||
          file.size > MAX_IMAGE_SIZE_BYTES,
      )
    ) {
      setErrors((old) => ({ ...old, images: 'Chỉ nhận ảnh JPG không quá 5 MB.' }));
      return;
    }
    setErrors((old) => ({ ...old, images: '' }));
    setFiles((old) => [...old, ...incoming]);
  }
  function uploadChange(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  }
  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!save.isPending) addFiles(Array.from(event.dataTransfer.files));
  }
  function updateMedication(index: number, key: keyof PrescriptionMedication, value: string) {
    setPrescription((items) =>
      items.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)),
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!resultText.trim()) next.resultText = 'Vui lòng nhập kết quả khám và điều trị.';
    if (existingImages.length + files.length > MAX_IMAGES_PER_VISIT)
      next.images = 'Hãy lưu các ảnh cần xóa trước, sau đó thêm ảnh mới.';
    if (prescription.some((item) => !item.name.trim() || !item.dosage.trim()))
      next.prescription = 'Mỗi dòng thuốc cần có tên thuốc và liều dùng.';
    if (
      followUpDate &&
      (followUpDate <= appointment.date ||
        followUpDate > addDays(appointment.date, FOLLOW_UP_MAX_DAYS) ||
        !isWeekday(followUpDate))
    )
      next.followUpDate = `Ngày tái khám phải là ngày làm việc, sau ngày khám và không quá ${FOLLOW_UP_MAX_DAYS} ngày.`;
    setErrors(next);
    setPartialSaveError(null);
    if (!Object.keys(next).length && !save.isPending && !uploadUnconfirmed && !deletionUnconfirmed)
      save.mutate();
  }
  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6"
    >
      <fieldset
        disabled={save.isPending}
        className="space-y-5 rounded-lg border border-line bg-surface p-6"
      >
        <div>
          <label htmlFor="resultText" className="text-body-14-medium">
            Kết quả khám và điều trị *
          </label>
          <textarea
            id="resultText"
            value={resultText}
            onChange={(event) => setResultText(event.target.value)}
            aria-invalid={Boolean(errors.resultText)}
            className="mt-2 min-h-32 w-full rounded-md border border-line p-3"
          />
          {errors.resultText && (
            <p role="alert" className="text-danger-text">
              {errors.resultText}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="labResults" className="text-body-14-medium">
            Kết quả cận lâm sàng
          </label>
          <textarea
            id="labResults"
            value={labResults}
            onChange={(event) => setLabResults(event.target.value)}
            className="mt-2 min-h-24 w-full rounded-md border border-line p-3"
          />
        </div>
        <section className="space-y-3">
          <h2 className="text-title-16">Đơn thuốc</h2>
          {prescription.map((item, index) => (
            <div key={index} className="space-y-3 rounded-md border border-line p-4">
              <Input
                label={`Tên thuốc ${index + 1}`}
                required
                maxLength={200}
                value={item.name}
                onChange={(event) => updateMedication(index, 'name', event.target.value)}
              />
              <Input
                label={`Liều dùng ${index + 1}`}
                required
                maxLength={200}
                value={item.dosage}
                onChange={(event) => updateMedication(index, 'dosage', event.target.value)}
              />
              <Input
                label={`Hướng dẫn thêm ${index + 1}`}
                maxLength={500}
                value={item.instructions}
                onChange={(event) => updateMedication(index, 'instructions', event.target.value)}
              />
              <Button
                variant="ghost"
                onClick={() =>
                  setPrescription((items) => items.filter((_, itemIndex) => itemIndex !== index))
                }
              >
                Xóa thuốc
              </Button>
            </div>
          ))}
          {errors.prescription && (
            <p role="alert" className="text-danger-text">
              {errors.prescription}
            </p>
          )}
          <Button
            variant="secondary"
            onClick={() =>
              setPrescription((items) => [...items, { name: '', dosage: '', instructions: '' }])
            }
          >
            Thêm thuốc
          </Button>
        </section>
        <section className="space-y-3">
          <h2 className="text-title-16">Ảnh kết quả</h2>
          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={drop}
            className="rounded-md border border-line p-4"
          >
            <label htmlFor="images">Chọn hoặc kéo thả ảnh JPG, tối đa 5 MB mỗi ảnh</label>
            <input
              id="images"
              type="file"
              accept="image/jpeg,.jpg,.jpeg"
              multiple
              disabled={save.isPending}
              onChange={uploadChange}
              className="mt-2 block w-full"
            />
          </div>
          {errors.images && (
            <p role="alert" className="text-danger-text">
              {errors.images}
            </p>
          )}
          <ul className="space-y-2">
            {visibleImages.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span>
                  {item.name} · {Math.ceil(item.size / 1024)} KB
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeletedIds((ids) => [...ids, item.id])}
                >
                  Xóa ảnh
                </Button>
              </li>
            ))}
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2">
                <span>
                  {file.name} · {Math.ceil(file.size / 1024)} KB
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setFiles((items) => items.filter((_, itemIndex) => itemIndex !== index))
                  }
                >
                  Xóa ảnh
                </Button>
              </li>
            ))}
          </ul>
          <p className="text-body-14 text-ink-secondary">
            Ảnh mới được tải lên trước khi lưu; ảnh cũ chỉ xóa sau khi lưu kết quả thành công.
          </p>
        </section>
        <DateField
          label="Ngày tái khám"
          min={addDays(appointment.date, 1)}
          max={addDays(appointment.date, FOLLOW_UP_MAX_DAYS)}
          value={followUpDate}
          error={errors.followUpDate}
          onChange={(event) => setFollowUpDate(event.target.value)}
          helper="Hệ thống gửi email nhắc trước một ngày."
        />
        {uploadUnconfirmed && (
          <p role="alert" className="text-danger-text">
            Không xác định được ảnh đã tải lên hay chưa. Hãy lưu lại nội dung đang nhập, tải lại
            trang và kiểm tra danh sách ảnh trước khi thử lại.
          </p>
        )}
        {partialSaveError && (
          <p role="alert" className="text-danger-text">
            {partialSaveError}
          </p>
        )}
        {save.isError && (
          <p role="alert" className="text-danger-text">
            {message(save.error)} Các ảnh đã xử lý thành công sẽ được giữ lại.
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" disabled={save.isPending} onClick={() => void navigate(-1)}>
            Hủy
          </Button>
          <Button
            type="submit"
            isLoading={save.isPending}
            disabled={uploadUnconfirmed || deletionUnconfirmed}
          >
            Lưu kết quả và hoàn tất
          </Button>
        </div>
      </fieldset>
      <aside className="space-y-4 rounded-lg border border-line bg-surface p-6">
        <h2 className="text-heading-20 text-forest">Thông tin bệnh nhân</h2>
        <p>
          {appointment.patient.fullName} · {appointment.patient.patientCode}
        </p>
        <AllergyAlert
          status={appointment.patient.allergyStatus}
          note={appointment.patient.allergyNote}
        />
        <h3 className="text-title-16">Lần khám trước</h3>
        {appointment.previousVisit ? (
          <>
            <p>
              {formatShortDateVN(appointment.previousVisit.date)} ·{' '}
              {appointment.previousVisit.specialty.name}
            </p>
            <p>{appointment.previousVisit.summary}</p>
            <ul>
              {appointment.previousVisit.images.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-forest underline"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Chưa có lần khám trước.</p>
        )}
      </aside>
    </form>
  );
}

export function DoctorExamResultPage() {
  const { id } = useParams();
  const number = Number(id);
  const valid = Boolean(id && /^\d+$/.test(id) && Number.isSafeInteger(number) && number > 0);
  const appointment = useQuery({
    queryKey: ['doctor', 'appointment', number],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorAppointmentDetail>(`/api/doctor/appointments/${number}`, { signal }),
    enabled: valid,
    retry: false,
  });
  const result = useQuery({
    queryKey: ['doctor', 'exam-result', number],
    queryFn: ({ signal }) =>
      apiClient.get<ExamResult>(`/api/doctor/appointments/${number}/exam-result`, { signal }),
    enabled: valid,
    retry: false,
  });
  if (!valid) return <p role="alert">Mã lịch hẹn không hợp lệ.</p>;
  if (appointment.isPending || result.isPending)
    return <p role="status">Đang tải kết quả khám...</p>;
  if (appointment.isError || result.isError)
    return (
      <div>
        <p role="alert">{message(appointment.error ?? result.error)}</p>
        <Button
          onClick={() => {
            void appointment.refetch();
            void result.refetch();
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  return (
    <section className="space-y-6">
      <Link to="/bac-si/lich-hen" className="text-forest underline">
        Lịch hẹn hôm nay
      </Link>
      <div>
        <h1 className="text-heading-32 text-forest">Nhập kết quả khám</h1>
        <p className="mt-2 text-ink-secondary">
          {appointment.data.patient.fullName} · Số {appointment.data.ticketNumber ?? '—'} ·{' '}
          {formatDateVN(appointment.data.date)} · {formatTimeSlot(appointment.data.timeSlot)}
        </p>
      </div>
      <ResultForm key={number} appointment={appointment.data} initial={result.data} />
    </section>
  );
}
