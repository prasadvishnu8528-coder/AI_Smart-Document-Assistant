def chunk_pages(pages: list[tuple[int, str]], size: int = 900, overlap: int = 150) -> list[tuple[int, str]]:
    """Split each page into overlapping chunks. Each chunk remembers its page number."""
    chunks: list[tuple[int, str]] = []
    for number, raw in pages:
        text = " ".join(raw.split())
        if len(text) < 20:
            continue
        start = 0
        while start < len(text):
            end = min(start + size, len(text))
            if end < len(text):
                cut = text.rfind(" ", start + size // 2, end)
                end = cut if cut != -1 else end
            chunks.append((number, text[start:end].strip()))
            if end >= len(text):
                break
            start = max(end - overlap, start + 1)
    return chunks
