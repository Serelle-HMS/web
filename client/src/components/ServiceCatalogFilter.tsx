import { Search, Stethoscope } from 'lucide-react';
import type { FormEvent } from 'react';
import { DirectorySelect } from './SpecialtySelect';

export interface ServiceFilters {
  specialty: string;
  query: string;
}

export function ServiceCatalogFilter({
  specialties,
  value,
  onApply,
}: {
  specialties: readonly string[];
  value: ServiceFilters;
  onApply: (filters: ServiceFilters) => void;
}) {
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onApply({
      specialty: String(data.get('specialty') ?? ''),
      query: String(data.get('query') ?? '').trim(),
    });
  }

  return (
    <div className="package-filters">
      <form
        key={JSON.stringify(value)}
        className="directory-search package-filters__fields"
        onSubmit={apply}
        role="search"
        aria-label="Tìm dịch vụ khám"
      >
        <span className="package-filters__caption" aria-hidden="true">
          Lọc theo
        </span>
        <DirectorySelect
          label="Chuyên khoa"
          icon={<Stethoscope size={19} aria-hidden="true" />}
          options={[
            { value: '', label: 'Tất cả chuyên khoa' },
            ...specialties.map((label) => ({ value: label, label })),
          ]}
          name="specialty"
          defaultValue={value.specialty}
        />
        <label className="directory-field directory-search__name">
          <span className="directory-field__label">Từ khóa</span>
          <span className="directory-field__control">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              name="query"
              placeholder="Tìm theo tên dịch vụ"
              defaultValue={value.query}
            />
          </span>
        </label>
        <button type="submit" className="booking-button directory-search__submit">
          Áp dụng
        </button>
      </form>
      {(value.specialty || value.query) && (
        <button
          className="package-filters__clear"
          type="button"
          onClick={() => onApply({ specialty: '', query: '' })}
        >
          Xóa bộ lọc
        </button>
      )}
    </div>
  );
}
