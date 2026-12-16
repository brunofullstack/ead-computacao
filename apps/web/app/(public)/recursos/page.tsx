import type { Metadata } from "next";
import { ExternalCourse } from "@/components/external-course";
import curriculum from "../../../../../data/curriculum.json";

export const metadata: Metadata = {
  title: "Recursos",
  description: "Cursos para fazer antes da grade e sites para praticar programação.",
};

export default function ResourcesPage() {
  return (
    <>
      <h1>Recursos</h1>
      <p className="mt-3">Conteúdos opcionais para começar bem e para praticar.</p>
      {curriculum.preStudy.map((topic) => (
        <section key={topic.slug}>
          <h2>{topic.name}</h2>
          <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
            {topic.courses.map((course) => (
              <ExternalCourse key={course.slug} course={course} source={course.source} />
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h2>Onde praticar</h2>
        <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
          {curriculum.practiceResources.map((resource) => (
            <li key={resource.url} className="py-4">
              <h3 className="font-medium">
                <a href={resource.url} className="link">
                  {resource.name}
                </a>
              </h3>
              <p className="mt-1 text-sm">{resource.description}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
