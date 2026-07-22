# Build context = REPO ROOT (để COPY được llm/ + fixtures/) — xem docker-compose.yml
FROM python:3.12-slim
WORKDIR /srv
RUN useradd -m nexus
COPY backend/requirements.txt .
COPY llm/requirements.txt ./llm-requirements.txt
RUN pip install --no-cache-dir -r requirements.txt -r llm-requirements.txt
COPY backend/app ./app
COPY llm ./llm
COPY fixtures ./fixtures
# cache/log ghi lúc runtime — user nexus phải own (COPY mặc định để root → PermissionError)
RUN mkdir -p llm/cache ai-logs && chown -R nexus /srv
USER nexus
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
