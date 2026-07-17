import { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

export function Card({ children, style, className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`moga-card ${className ?? ''}`} style={{ padding: '1.25rem 1.4rem', ...style }} {...rest}>
      {children}
    </div>
  );
}

/** Envuelve tablas u otro contenido ancho: el scroll horizontal queda contenido
 * aquí adentro en vez de forzar scroll a toda la página en pantallas angostas. */
export function ScrollX({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <div style={{ overflowX: 'auto', ...style }}>{children}</div>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button className={`moga-btn moga-btn-${variant} ${className ?? ''}`} {...props} />;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="moga-input" {...props} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className="moga-select" {...props} />;
}

export function Label(props: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className="moga-label" {...props} />;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="moga-field">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

type BadgeTone = 'good' | 'warn' | 'bad' | 'neutral';

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`moga-badge moga-badge-${tone}`}>{children}</span>;
}

const ESTADO_EMPRESA_TONE: Record<string, BadgeTone> = {
  ACTIVA: 'good',
  PRUEBA: 'warn',
  INACTIVA: 'bad',
  CANCELADA: 'neutral',
};

export function EstadoEmpresaBadge({ estado }: { estado: string }) {
  return <Badge tone={ESTADO_EMPRESA_TONE[estado] ?? 'neutral'}>{estado}</Badge>;
}

export function Skeleton({ width = '100%', height = 16 }: { width?: string | number; height?: number }) {
  return <div className="moga-skeleton" style={{ width, height }} />;
}
