import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docsError, setDocsError] = useState("");
  const [activeId, setActiveIdState] = useState(() => Number(localStorage.getItem("asda_active")) || null);
  const [chats, setChats] = useState({});       // { [docId]: messages[] }
  const [analyses, setAnalyses] = useState({}); // { [docId]: latest analysis }

  const refreshDocuments = useCallback(async () => {
    try {
      const docs = await api.listDocuments();
      setDocuments(docs);
      setDocsError("");
      setActiveIdState((cur) => (docs.some((d) => d.id === cur) ? cur : docs[0]?.id ?? null));
    } catch (e) { setDocsError(e.message); }
    finally { setLoadingDocs(false); }
  }, []);

  useEffect(() => { refreshDocuments(); }, [refreshDocuments]);

  const setActiveId = (id) => { setActiveIdState(id); localStorage.setItem("asda_active", String(id)); };
  const activeDoc = documents.find((d) => d.id === activeId) || null;

  const value = useMemo(() => ({
    documents, loadingDocs, docsError, refreshDocuments, activeDoc, activeId, setActiveId,
    chats, setChats, analyses, setAnalyses,
  }), [documents, loadingDocs, docsError, refreshDocuments, activeDoc, activeId, chats, analyses]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
