// Power Query M Script: DimRecipient
// Role-playing dimension referencing DimCustomer without duplicating CSV import logic.
// Grain: One row per receiving customer account.
let
    Source = DimCustomer,
    RenamedColumns = Table.RenameColumns(Source, {
        {"Customer Reference", "Recipient Reference"},
        {"Current Balance", "Recipient Current Balance"},
        {"Snapshot Date", "Recipient Snapshot Date"}
    })
in
    RenamedColumns
