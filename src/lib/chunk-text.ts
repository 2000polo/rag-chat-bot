import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
  addStartIndex: true,
});

// - chunkSize: Maximum target size for each chunk.
// - chunkOverlap: Repeats some text from the previous chunk.
// - addStartIndex: Keeps track of where each chunk begins in the original text.
// - createDocuments(): Splits the original text into LangChain document objects.
// - pageContent: Contains the actual chunk text.

export async function splitText(text: string) {
  const chunks = await splitter.createDocuments([text]);

  return chunks
    .map((chunk, index) => ({
      index,
      content: chunk.pageContent.trim(),
      startIndex: chunk.metadata.startIndex,
    }))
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
