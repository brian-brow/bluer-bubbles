const URL_PATTERN = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi;
const TRAILING_PUNCTUATION = /[.,!?;:)\]}'"]+$/;

type LinkifiedTextProps = {
  text: string;
};

function splitTrailing(match: string): [string, string] {
  const trailing = match.match(TRAILING_PUNCTUATION)?.[0] ?? "";
  return [match.slice(0, match.length - trailing.length), trailing];
}

export function LinkifiedText({ text }: LinkifiedTextProps) {
  const parts = text.split(URL_PATTERN);

  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;

        const [url, trailing] = splitTrailing(part);
        const href = url.startsWith("www.") ? `https://${url}` : url;

        return (
          <span key={i}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-current/50 underline-offset-2 transition-[text-decoration-color] hover:decoration-current"
            >
              {url}
            </a>
            {trailing}
          </span>
        );
      })}
    </>
  );
}
