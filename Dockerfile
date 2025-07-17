FROM node:24-alpine

RUN npm install pm2 -g

ENV NODE_ENV production
ENV CERT "cert.pem"
ENV KEY "key.pem"

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

EXPOSE 80
EXPOSE 8080

CMD [ "pm2-runtime", "process.yml" ]
