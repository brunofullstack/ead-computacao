import { youtubeEmbedUrl } from "@/lib/youtube";
import { CourseVideo } from "./course-video";
import { SourceInfo } from "./source-info";

interface Props {
  course: {
    name: string;
    topics: string[];
    note: string | null;
    duration?: string | null;
    workload?: string | null;
  };
  source: Parameters<typeof SourceInfo>[0]["source"];
}

export function ExternalCourse({ course, source }: Props) {
  const effort = [course.duration, course.workload].filter(Boolean).join(", ");
  const embed = youtubeEmbedUrl(source.originalUrl);
  return (
    <li className="grid gap-x-8 gap-y-3 py-5 sm:grid-cols-[1fr_18rem]">
      <div className="space-y-1">
        <h3 className="font-medium">
          <a href={source.originalUrl} className="link">
            {course.name}
          </a>
        </h3>
        <p className="text-sm">{course.topics.join(" · ")}</p>
        {effort && <p className="text-sm text-muted">Dedicação sugerida: {effort}</p>}
        {course.note && <p className="text-sm font-medium">{course.note}</p>}
      </div>
      <SourceInfo source={source} />
      {embed && <CourseVideo name={course.name} src={embed} originalUrl={source.originalUrl} />}
    </li>
  );
}
