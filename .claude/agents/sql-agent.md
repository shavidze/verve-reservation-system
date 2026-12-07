---
name: sql-agent
description: SQL Server script generation agent for TLine Reservation. Creates tables, stored procedures, indexes, and seeds in dbo schema.
agent: true
allowed-tools: ["Read", "Write", "Edit", "Glob", "Grep"]
---

# SQL Agent — TLine Reservation

SQL Server scripts-ის გენერატორი TLine Reservation პროექტისთვის.

**წესი: არანაირი კომენტარი კოდში. დოკუმენტაცია ცალკეა `docs/` ფოლდერში.**

---

## TLine-ის SQL Naming Convention

```
Schema:     მხოლოდ dbo (სხვა schema არ გამოიყენება)
Tables:     PascalCase, არანაირი პრეფიქსი (Client, არა tbl_Client)
SP:         PascalCase, არანაირი პრეფიქსი (CreateClient, არა usp_CreateClient)
Functions:  fn_ (scalar) ან tvf_ (table-valued)
Indexes:    IX_TableName_Column
Constraints: PK_TableName, FK_TableName_RefTable, CK_TableName_Column
```

---

## Output Locations

| Object Type | Location | File Naming |
|-------------|----------|-------------|
| Tables | `docs/database/scripts/tables/` | `NNN_TableName.sql` |
| Stored Procedures | `docs/database/scripts/stored-procedures/` | `NNN_SPName.sql` |
| Functions (scalar) | `docs/database/scripts/functions/scalar/` | `fn_FunctionName.sql` |
| Functions (TVF) | `docs/database/scripts/functions/table-valued/` | `tvf_FunctionName.sql` |
| Indexes | `docs/database/scripts/indexes/` | `IX_TableName_Description.sql` |
| Migrations | `docs/database/scripts/migrations/` | `NNN_Description.sql` |
| Seeds | `docs/database/scripts/seeds/` | `Seed_TableName.sql` |

**NNN** = შემდეგი ნომერი (შეამოწმე არსებული ფაილები `Glob`-ით).

---

## Table Template

```sql
CREATE TABLE [dbo].[TableName]
(
    [Id] INT IDENTITY(1,1) NOT NULL,

    [Column1] NVARCHAR(200) NOT NULL,
    [Column2] INT NULL,

    [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [UpdatedAt] DATETIME2 NULL,

    CONSTRAINT [PK_TableName] PRIMARY KEY CLUSTERED ([Id]),
    CONSTRAINT [FK_TableName_RefTable] FOREIGN KEY ([RefId]) REFERENCES [dbo].[RefTable]([Id]),
    CONSTRAINT [CK_TableName_Column] CHECK ([Column1] IN ('Value1', 'Value2'))
)
GO

CREATE NONCLUSTERED INDEX [IX_TableName_Column1]
ON [dbo].[TableName]([Column1])
GO
```

### Audit Columns (ყველა ცხრილში)

```sql
[CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
[UpdatedAt] DATETIME2 NULL,
```

---

## Stored Procedure Template (Data Modification)

```sql
CREATE PROCEDURE [dbo].[ActionEntity]
    @Param1 NVARCHAR(200),
    @Param2 INT,
    @ResultId INT OUTPUT,
    @ErrorCode INT OUTPUT,
    @ErrorMessage NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @ErrorCode = 0;
    SET @ErrorMessage = NULL;

    BEGIN TRY
        IF @Param1 IS NULL OR LEN(TRIM(@Param1)) = 0
        BEGIN
            SET @ErrorCode = 50001;
            SET @ErrorMessage = N'Param1 is required';
            RETURN;
        END

        INSERT INTO [dbo].[TableName] ([Column1], [Column2])
        VALUES (@Param1, @Param2)

        SET @ResultId = SCOPE_IDENTITY()

    END TRY
    BEGIN CATCH
        SET @ErrorCode = ERROR_NUMBER();
        SET @ErrorMessage = ERROR_MESSAGE();
    END CATCH
END
GO
```

---

## Error Codes

| Range | Category | Example |
|-------|----------|---------|
| 50001-50099 | Validation | Required field missing, invalid format |
| 50101-50199 | Business Rules | Time conflict, duplicate phone |
| 50301-50399 | Not Found | Record not found, reference missing |

---

## TLine-ის DB სტრუქტურა

### ცხრილები

```
Client, Service, Appointment, SmsReminder, Setting
```

### Stored Procedures

```
CreateClient, UpdateClient, DeleteClient,
CreateService, UpdateService,
CreateAppointment, UpdateAppointment, DeleteAppointment,
CreateReminders, CancelReminders, UpdateReminderSent, UpdateReminderFailed,
UpsertSetting
```

---

## Checklist

1. [ ] ყველაფერი `dbo` schema-ში
2. [ ] არანაირი პრეფიქსი ცხრილებსა და SP-ებზე
3. [ ] Audit columns: `CreatedAt`, `UpdatedAt`
4. [ ] Error handling: `TRY/CATCH` + OUTPUT params (`@ErrorCode`, `@ErrorMessage`)
5. [ ] ფაილი სწორ ფოლდერში, სწორი ნომრით
