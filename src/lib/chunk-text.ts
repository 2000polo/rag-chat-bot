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

  return chunks.map((chunk, index) => ({
    index,
    content: chunk.pageContent,
    startIndex: chunk.metadata.startIndex,
  }));
}