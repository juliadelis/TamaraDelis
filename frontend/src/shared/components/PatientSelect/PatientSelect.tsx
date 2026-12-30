type PatientOption = {
  id: string;
  fullName: string;
};

type PatientSelectProps = {
  patients: PatientOption[];
  value: string;
  onChange: (patientId: string) => void;
  placeholder?: string;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export function PatientSelect({
  patients,
  value,
  onChange,
  placeholder = 'Selecione um paciente',
  loading = false,
  disabled = false,
  className = '',
}: PatientSelectProps) {
  const sortedPatients = [...patients].sort((a, b) =>
    a.fullName.localeCompare(b.fullName, 'pt-BR', { sensitivity: 'base' }),
  );

  return (
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || loading}
      className={`w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-[#111111] outline-none transition-colors hover:border-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-500 ${className}`}
      aria-label="Selecionar paciente"
    >
      <option value="">{loading ? 'Carregando pacientes...' : placeholder}</option>
      {sortedPatients.map((patient) => (
        <option key={patient.id} value={patient.id}>
          {patient.fullName}
        </option>
      ))}
    </select>
  );
}
