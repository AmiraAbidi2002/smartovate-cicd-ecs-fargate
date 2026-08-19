FROM public.ecr.aws/docker/library/node:20-alpine




WORKDIR /app

# Aucune dependance npm a installer (l'app n'utilise que les modules
#RUN npm install --production
# natifs de Node.js), mais on garde package.json pour "npm test".
COPY package.json ./
COPY lib.js stockage.js server.js test.js ./
COPY public ./public
COPY data.json ./data.json

# Point de montage EFS (Sprint 3). Le dossier existe deja au demarrage
# du conteneur, meme si aucun volume n'est encore attache (utile pour
# tester l'image en local sans EFS).
RUN mkdir -p /mnt/efs/data

EXPOSE 3000

# DATA_DIR pointe vers le volume EFS une fois monte par ECS (Sprint 3).
# En local (docker run sans EFS), ce dossier reste local au conteneur.
ENV DATA_DIR=/mnt/efs/data

CMD ["node", "server.js"]
