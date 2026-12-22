/**
 * Design tokens for JS consumers (Ant Design theme, canvas charts) that cannot read CSS variables.
 * Values mirror the :root block of src/app/globals.css: change both together. See docs/design.md.
 */
export const colors = {
  primary: "#ffc400",
  primaryText: "#947000",
  primaryTextHover: "#d4a200",
  primarySofter: "#fffbeb",
  text: "#171717",
  textMuted: "#6b685f",
  bg: "#f8f7f4",
  tableHeaderBg: "#faf9f6",
  border: "#e4e0d7",
  borderSubtle: "#efede6",
} as const;

export const radius = { md: 10, lg: 14 } as const;
