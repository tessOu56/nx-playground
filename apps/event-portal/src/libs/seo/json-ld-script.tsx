import {
  serializeJsonLd,
  type JsonLdNode,
} from '@/libs/seo/json-ld';

export function JsonLdScript({
  data,
  id,
}: {
  data: JsonLdNode | JsonLdNode[];
  id?: string;
}) {
  const nodes = Array.isArray(data) ? data : [data];
  return (
    <>
      {nodes.map((node, index) => (
        <script
          key={id ? `${id}-${index}` : index}
          id={id ? `${id}-${index}` : undefined}
          type='application/ld+json'
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
    </>
  );
}
