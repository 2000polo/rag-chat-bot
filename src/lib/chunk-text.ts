import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

// - chunkSize: Maximum target size for each chunk.
// - chunkOverlap: Repeats some text from the previous chunk.
// - createDocuments(): Splits the original text into LangChain document objects.
// - pageContent: Contains the actual chunk text.
// - startIndex: Character offset of each chunk in the original text.

export async function splitText(text: string) {
  const chunks = await splitter.createDocuments([text]);
  let searchFrom = 0;

  return chunks
    .map((chunk, index) => {
      const rawContent = chunk.pageContent;
      const startIndex = text.indexOf(rawContent, searchFrom);

      if (startIndex !== -1) {
        searchFrom = startIndex + 1;
      }

      return {
        index,
        content: rawContent.trim(),
        startIndex: startIndex === -1 ? null : startIndex,
      };
    })
    .filter((chunk) => {
      if (!chunk.content) return false;

      // Exclude page markers such as "-- 1 of 2 --"
      if (/^[-–—\s\d]+of[-–—\s\d]+$/i.test(chunk.content)) {
        return false;
      }

      // Exclude chunks containing only separators and numbers
      if (/^[-–—\s\d]+$/.test(chunk.content)) {
        return false;
      }

      return true;
    });
}
