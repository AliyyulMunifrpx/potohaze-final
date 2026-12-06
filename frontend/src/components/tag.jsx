// Pilih warna lewat satu prop: danger | success | warning | info.
// Tanpa prop = warna bawaan (accent).
export default function UniversalTag({
  danger,
  success,
  warning,
  info,
  children,
}) {
  const tone = danger
    ? "border border-transparent bg-red-600 text-white dark:bg-red-500/20 dark:border-red-500"
    : success
      ? "border border-transparent bg-green-600 text-white dark:bg-green-500/20 dark:border-green-500"
      : warning
        ? "border border-transparent bg-yellow-400 text-black dark:bg-yellow-500/20 dark:text-white dark:border-yellow-500"
        : info
          ? "border border-transparent bg-blue-600 text-white dark:bg-blue-500/20 dark:border-blue-500"
          : "border border-transparent bg-accent text-primary dark:bg-accent/20 dark:text-white dark:border-accent";
  return <span className={`${tone} px-2 py-1 rounded-full`}>{children}</span>;
}
