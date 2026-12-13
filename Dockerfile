FROM alpine:3.23
RUN apk add --no-cache sing-box nodejs
WORKDIR /app
COPY server.js start.sh ./
ENV PORT=3000
EXPOSE 3000
CMD ["sh", "start.sh"]







