/** Junta classes CSS, ignorando as ausentes. */
export function juntarClasses(...classes: readonly (string | false | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
