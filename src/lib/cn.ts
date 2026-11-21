/**
 * Simple class name utility that merges class strings.
 * Returns string | undefined (or string) to match React class names.
 */
export function cn(
  ...classes: (string | undefined | false | null | 0)[]
): string {
  return classes
    .filter((c): c is string => Boolean(c && typeof c === "string"))
    .join(" ");
}
