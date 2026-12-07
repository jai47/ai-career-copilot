import { useId } from 'react';

interface FilterChipGroupProps {
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
}

export default function FilterChipGroup({
  label,
  options,
  selected,
  onChange,
}: FilterChipGroupProps) {
  const labelId = useId();
  const toggle = (value: string) => {
    onChange(
      selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value],
    );
  };

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="text-[13px] font-medium text-ink mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(option.value)}
              className={`px-3.5 py-1.5 text-[13px] font-medium rounded-full border cursor-pointer transition-colors ${
                active
                  ? 'bg-accent text-white border-accent'
                  : 'bg-soft text-ink border-transparent hover:bg-accent-soft'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
