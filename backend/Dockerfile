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
ENV JPA_BOOTSTRAP_MODE=default
ENV SPRING_LAZY_INIT=true
ENV SPRINGDOC_ENABLED=false
ENV HIBERNATE_JDBC_METADATA_ACCESS=false
ENV TOMCAT_MIN_SPARE_THREADS=2
ENV JAVA_TOOL_OPTIONS="-Xms96m -Xmx224m -XX:MaxMetaspaceSize=144m -XX:ReservedCodeCacheSize=48m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Duser.timezone=Asia/Kolkata -Djava.net.preferIPv4Stack=true"
EXPOSE 10000

ENTRYPOINT ["sh", "-c", "java -Dserver.address=0.0.0.0 -Dserver.port=${PORT:-${SERVER_PORT:-8080}} -Dspring.jpa.properties.jakarta.persistence.database-product-name=PostgreSQL -Dspring.jpa.properties.jakarta.persistence.database-major-version=17 -jar /app/extracted/app.jar"]
