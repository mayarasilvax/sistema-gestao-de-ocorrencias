import Link from "next/link";
import { Button } from "@/components/ui/button";

/**
 * Botão que navega — com a aparência de botão e a semântica de link.
 *
 * O `Button` do Base UI assume `<button>` nativo por padrão. Ao renderizar um
 * `<Link>` (que vira `<a>`), é preciso desligar `nativeButton`, senão a
 * semântica nativa de botão é mantida sobre um elemento que não é um, o que
 * atrapalha formulários e leitores de tela.
 *
 * Concentrar esse pareamento aqui evita repetir a configuração — e esquecê-la —
 * em cada ponto de navegação.
 */
export function BotaoLink({
  href,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "render" | "nativeButton"> & {
  href: React.ComponentProps<typeof Link>["href"];
}) {
  return (
    <Button nativeButton={false} render={<Link href={href} />} {...props}>
      {children}
    </Button>
  );
}
