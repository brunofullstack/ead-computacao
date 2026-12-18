import type { Book } from "@ead/db";
import { bookReader } from "@/lib/book-reader";
import { BookReader } from "./book-reader";

export function BookList({ books }: { books: Book[] }) {
  return (
    <ul className="mt-3 divide-y divide-line border-y border-line">
      {books.map((book) => (
        <BookItem key={book.id} book={book} />
      ))}
    </ul>
  );
}

function BookItem({ book }: { book: Book }) {
  const details = [book.edition, book.year, book.isbn && `ISBN ${book.isbn}`].filter(Boolean);
  const reader = book.onlineUrl ? bookReader(book.onlineUrl) : null;
  return (
    <li className="space-y-2 py-4 wrap-anywhere">
      <h3 className="font-medium">
        {book.title}
        {book.onlineUrl && (
          <span className="ml-2 rounded bg-green-100 px-2 py-0.5 text-sm whitespace-nowrap text-green-900 dark:bg-green-950 dark:text-green-200">
            Gratuito
          </span>
        )}
      </h3>
      {book.authors && <p className="text-sm">{book.authors}</p>}
      {details.length > 0 && <p className="text-sm text-muted">{details.join(" · ")}</p>}
      {book.description && (
        <details>
          <summary className="cursor-pointer py-1 text-sm">
            Sobre o livro<span className="sr-only">: {book.title}</span>
          </summary>
          <p className="mt-1 text-sm whitespace-pre-line">{book.description}</p>
        </details>
      )}
      {book.onlineUrl && reader && (
        <BookReader
          title={book.title}
          url={book.onlineUrl}
          license={reader.license}
          slow={reader.slow}
        />
      )}
      {book.onlineUrl && !reader && (
        <p>
          <a href={book.onlineUrl} target="_blank" rel="noopener" className="link">
            Ler no site original (nova aba)<span className="sr-only">: {book.title}</span>
          </a>
        </p>
      )}
    </li>
  );
}
