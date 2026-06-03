-- PolyArch Orders - SQL Server init for User Service
-- Creates tables for Users + Outbox (Transactional Outbox Pattern)
-- Matches exactly the EF Core models in Infrastructure/Persistence/UserDbContext.cs + Entities/OutboxEntry.cs + Domain.Entities.User
-- Ids use UNIQUEIDENTIFIER (Guid) to match C# Guid.
-- Run via sqlcmd from an init container/job after sqlserver is healthy.

-- Ensure the application DB exists (connection strings in compose use UserDb)
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'UserDb')
BEGIN
    CREATE DATABASE [UserDb];
END;
GO

USE [UserDb];
GO

-- Users table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
BEGIN
    CREATE TABLE [dbo].[Users] (
        [Id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        [Email] NVARCHAR(256) NOT NULL,
        [FullName] NVARCHAR(200) NOT NULL,
        [CreatedAt] DATETIME2 NOT NULL
    );

    CREATE UNIQUE INDEX [IX_Users_Email] ON [dbo].[Users] ([Email]);
END;
GO

-- Outbox table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Outbox' AND xtype='U')
BEGIN
    CREATE TABLE [dbo].[Outbox] (
        [Id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        [EventType] NVARCHAR(100) NOT NULL,
        [Source] NVARCHAR(100) NOT NULL,
        [Payload] NVARCHAR(MAX) NOT NULL,           -- JSON of CloudEvent
        [CreatedAt] DATETIME2 NOT NULL,
        [PublishedAt] DATETIME2 NULL,
        [Error] NVARCHAR(MAX) NULL
    );

    CREATE INDEX [IX_Outbox_PublishedAt_CreatedAt] ON [dbo].[Outbox] ([PublishedAt], [CreatedAt]);
END;
GO

PRINT 'User Service SQL Server schema (Users + Outbox) initialized.';
GO