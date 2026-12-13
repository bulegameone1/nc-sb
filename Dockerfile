FROM node:22-alpine
RUN apk add --no-cache sing-box
WORKDIR /app
COPY server.js start.sh ./
ENV PORT=3000
EXPOSE 3000
CMD ["sh", "start.sh"]
