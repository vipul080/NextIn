# One image = the Spring Boot backend with the React web app built into it.

# ---- 1. Build the React web app ----
FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- 2. Build the Spring Boot jar, with the web app as its static files ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn .mvn
# Download dependencies in their own layer, so code changes don't re-download them
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src src
COPY --from=web /web/dist src/main/resources/static
# Tests need Docker (Testcontainers), so they run in CI, not inside this build
RUN ./mvnw -q -B -DskipTests package

# ---- 3. Run: small JRE image, non-root user ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --no-create-home nextin
COPY --from=build /app/target/NextIn-*.jar app.jar
USER nextin
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError" \
    SHOW_SQL=false \
    PORT=8080
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
