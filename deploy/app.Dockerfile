# Runtime-only image: deploy.sh builds the jar on your machine, so the server never compiles anything
# (a 1 GB VM doesn't have the memory for Maven).
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --no-create-home nextin
COPY build/app.jar app.jar
USER nextin
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
