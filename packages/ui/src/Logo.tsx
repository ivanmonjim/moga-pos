import logo from './moga-logo.png';

export function Logo({ height = 28 }: { height?: number }) {
  return <img src={logo} alt="MOGA" style={{ height, width: 'auto', display: 'block' }} />;
}

export function LogoMark({ size = 32 }: { size?: number }) {
  // Recorte aproximado del isotipo (lado izquierdo del logo) para usos
  // compactos (favicon-like, avatar). Si se dispone del isotipo aislado
  // en un archivo aparte, sustituir aquí.
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: 'var(--moga-gradient)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 800,
        fontFamily: 'var(--moga-font-display)',
        fontSize: size * 0.5,
      }}
    >
      M
    </div>
  );
}
