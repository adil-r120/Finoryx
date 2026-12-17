// Power Query M Script: DimSender
// Role-playing dimension referencing DimCustomer without duplicating CSV import logic.
// Grain: One row per sending customer account.
let
    Source = DimCustomer,
    RenamedColumns = Table.RenameColumns(Source, {
        {"Customer Reference", "Sender Reference"},
        {"Current Balance", "Sender Current Balance"},
        {"Snapshot Date", "Sender Snapshot Date"}
    })
in
    RenamedColumns
