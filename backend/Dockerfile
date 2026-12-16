# Multi-stage Dockerfile for Pagirvu Java 21 Spring Boot Backend (Render / Cloud Ready)
FROM eclipse-temurin:21-jdk-jammy AS build
WORKDIR /app

COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

COPY src ./src
RUN ./mvnw -B -DskipTests package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

RUN mkdir -p /app/private-uploads
COPY --from=build /app/target/*.jar /app/app.jar

ENV FILE_STORAGE_PATH=/app/private-uploads
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-${SERVER_PORT:-8080}} -jar /app/app.jar"]
