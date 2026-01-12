"""
RAG Agent - Base class for agents with document retrieval
"""
from typing import Any, Dict, List, Optional
import os

from app.agents.base_agent import BaseAgent

class RAGAgent(BaseAgent):
    def __init__(
        self,
        name: str,
        context: str,
        documents: List[str] = None,
        model_name: str = None,
        api_key: str = None,
        input_config: Dict[str, Any] = None,
        output_config: Dict[str, Any] = None
    ):
        super().__init__(name, context, model_name, api_key, input_config, output_config)
        self.documents = documents or []
        self.embeddings = []
        self.document_chunks = []
        
    async def load_documents(self, file_paths: List[str]):
        """Load and process documents for RAG"""
        for path in file_paths:
            if os.path.exists(path):
                content = await self._read_document(path)
                chunks = self._chunk_text(content)
                self.document_chunks.extend(chunks)
                self.documents.append(path)
    
    async def _read_document(self, path: str) -> str:
        """Read document content based on file type"""
        ext = os.path.splitext(path)[1].lower()
        
        if ext == '.pdf':
            try:
                from PyPDF2 import PdfReader
                reader = PdfReader(path)
                text = ""
                for page in reader.pages:
                    text += page.extract_text() + "\n"
                return text
            except Exception as e:
                return f"Error reading PDF: {e}"
        elif ext == '.csv':
            import pandas as pd
            df = pd.read_csv(path)
            return df.to_string()
        else:
            with open(path, 'r', encoding='utf-8') as f:
                return f.read()
    
    def _chunk_text(self, text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
        """Split text into overlapping chunks"""
        chunks = []
        start = 0
        while start < len(text):
            end = start + chunk_size
            chunk = text[start:end]
            chunks.append(chunk)
            start = end - overlap
        return chunks
    
    async def retrieve_context(self, query: str, top_k: int = 3) -> str:
        """Retrieve relevant context from documents"""
        if not self.document_chunks:
            return ""
        
        # Simple keyword-based retrieval (can be enhanced with embeddings)
        query_words = set(query.lower().split())
        scored_chunks = []
        
        for chunk in self.document_chunks:
            chunk_words = set(chunk.lower().split())
            score = len(query_words.intersection(chunk_words))
            scored_chunks.append((score, chunk))
        
        scored_chunks.sort(reverse=True, key=lambda x: x[0])
        top_chunks = [chunk for _, chunk in scored_chunks[:top_k]]
        
        return "\n\n---\n\n".join(top_chunks)
    
    async def process(self, input_data: Any) -> Any:
        """Process with RAG context"""
        query = input_data.get("query", str(input_data))
        
        # Retrieve relevant context
        rag_context = await self.retrieve_context(query)
        
        # Build messages with RAG context
        messages = [
            {"role": "system", "content": self.context},
            {"role": "user", "content": f"Context from documents:\n{rag_context}\n\nQuery: {query}"}
        ]
        
        response = await self.call_llm(messages)
        return {"response": response, "sources": self.documents[:3]}
