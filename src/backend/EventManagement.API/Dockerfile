FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["src/backend/EventManagement.Domain/EventManagement.Domain.csproj", "src/backend/EventManagement.Domain/"]
COPY ["src/backend/EventManagement.Application/EventManagement.Application.csproj", "src/backend/EventManagement.Application/"]
COPY ["src/backend/EventManagement.Infrastructure/EventManagement.Infrastructure.csproj", "src/backend/EventManagement.Infrastructure/"]
COPY ["src/backend/EventManagement.API/EventManagement.API.csproj", "src/backend/EventManagement.API/"]
RUN dotnet restore "src/backend/EventManagement.API/EventManagement.API.csproj"
COPY . .
WORKDIR "/src/src/backend/EventManagement.API"
RUN dotnet publish "EventManagement.API.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080
ENTRYPOINT ["dotnet", "EventManagement.API.dll"]
