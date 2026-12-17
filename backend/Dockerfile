# Multi-stage Dockerfile for Pagirvu Java 21 Spring Boot Backend (Render / Cloud Ready)
FROM eclipse-temurin:21-jdk-jammy AS build
WORKDIR /app

COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

COPY src ./src
RUN ./mvnw -B -DskipTests package && \
    java -Djarmode=tools -jar target/pagirvu-backend-*.jar extract --destination /app/extracted --application-filename app.jar

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

RUN mkdir -p /app/private-uploads
COPY --from=build /app/extracted /app/extracted

ENV TZ=Asia/Kolkata
ENV FILE_STORAGE_PATH=/app/private-uploads
ENV JPA_DDL_AUTO=none
ENV JAVA_TOOL_OPTIONS="-Xms128m -Xmx384m -XX:MaxMetaspaceSize=160m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Duser.timezone=Asia/Kolkata"
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-${SERVER_PORT:-8080}} -jar /app/extracted/app.jar"]
