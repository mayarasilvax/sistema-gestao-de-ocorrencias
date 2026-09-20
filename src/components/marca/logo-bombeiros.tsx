/** Chama do brasão, usada no cabeçalho e na tela de login. */
export function LogoBombeiros({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 40"
      className={className}
      role="img"
      aria-label="Brasão do Corpo de Bombeiros"
    >
      <path
        d="M16 0c1.6 6.2-1.4 9.1-4.6 12.2C7.7 15.6 4 19.2 4 25.3 4 33.4 9.7 40 16 40s12-6.6 12-14.7c0-4.6-2.1-7.6-4.3-10.3-1 1.5-2.2 2.6-3.8 3.2 1.1-5.9-2.4-13.2-3.9-18.2Z"
        fill="#f5a623"
      />
      <path
        d="M16 40c4 0 7.3-4 7.3-8.9 0-3.6-2.1-5.7-4-7.7-1.2-1.3-2.4-2.6-2.9-4.4-1 3.3-3 5-4.6 6.8-1.6 1.8-3.1 3.7-3.1 5.3C8.7 36 12 40 16 40Z"
        fill="#e2452b"
      />
      <path
        d="M16 40c2 0 3.7-2.2 3.7-4.9 0-2-1.2-3.2-2.2-4.3-.7-.8-1.3-1.5-1.6-2.5-.6 1.9-1.7 2.9-2.5 3.9-.9 1-1.7 2-1.7 2.9 0 2.7 2.3 4.9 4.3 4.9Z"
        fill="#ffd66b"
      />
    </svg>
  );
}
