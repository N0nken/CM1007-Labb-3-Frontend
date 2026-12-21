# =========================================
# Stage: Development (Vite React.js App)
# =========================================
ARG NODE_VERSION=24.14.0-alpine
 
FROM node:${NODE_VERSION} AS dev

# Set working directory inside the container
WORKDIR /app
 
# Copy package files
COPY package*.json ./
 
# Install dependencies
RUN npm install
 
# Copy rest of the source code
COPY . .
 
# Ensure the "node" user owns the application files
RUN chown -R node:node /app

ENV VITE_API_HOST=http://host.docker.internal \
    VITE_MESSAGES_SERVICE_URL=http://host.docker.internal:8001 \
    VITE_USER_SERVICE_URL=http://host.docker.internal:8002 \
    VITE_PATIENTS_SERVICE_URL=http://host.docker.internal:8003 \
    VITE_IMAGES_SERVICE_URL=http://host.docker.internal:8004 \
    VITE_SEARCH_SERVICE_URL=http://host.docker.internal:8005
 
# Switch to the built-in non-root "node" user
USER node
 
 
# Expose Vite dev server port
EXPOSE 5173
 
# Run Vite in dev mode, accessible outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
