import type { ComponentProps, MouseEvent } from "react";
import { hrefFor, isCurrent, navigate, usePathname, type Target } from "@/lib/navigation.ts";

/**
 * A link to a page inside ALGM. It is a real link, so it can be opened in a new
 * tab or copied, but a plain click moves to the page without reloading the app.
 * A link to the page you are on, or to the section it sits under, is marked as
 * the current page for screen readers.
 */
export function Link({
  to,
  params,
  search,
  onClick,
  ...props
}: Target & Omit<ComponentProps<"a">, "href">) {
  const pathname = usePathname();
  const target: Target = { to };
  if (params) target.params = params;
  if (search) target.search = search;
  const href = hrefFor(target);

  function follow(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    if (props.target && props.target !== "_self") return;
    e.preventDefault();
    navigate(href);
  }

  return (
    <a
      aria-current={isCurrent(pathname, href) ? "page" : undefined}
      {...props}
      href={href}
      onClick={follow}
    />
  );
}
