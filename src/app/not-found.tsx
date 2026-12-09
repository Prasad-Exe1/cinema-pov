import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="page-container flex min-h-[60vh] flex-col items-start justify-center py-16">
      <p className="eyebrow">404 · No sightline</p>
      <h1 className="mt-4 text-4xl font-medium tracking-[-0.05em] sm:text-5xl">
        This screen is not mapped.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-muted">
        The theatre or auditorium you are looking for is not in the demo
        dataset, or the link has changed.
      </p>
      <Link
        href="/theatres"
        className={buttonVariants({
          variant: "primary",
          size: "md",
          className: "mt-7",
        })}
      >
        <ArrowLeft className="size-4" />
        Browse theatres
      </Link>
    </div>
  );
}
