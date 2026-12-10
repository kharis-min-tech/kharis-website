export function DepartmentIllustration({
  department,
  image,
}: {
  department: string;
  image: string;
}) {
  if (department !== "Children's Department") return null;

  return (
    <>
      <img
        src={image}
        alt="Illustration of a teacher sharing a Bible story with children"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <span className="pointer-events-none absolute inset-0 bg-black/20" aria-hidden="true" />
    </>
  );
}
