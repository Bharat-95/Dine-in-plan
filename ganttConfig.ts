// ganttProps.ts - Syncfusion version (replacement for BryntumGanttProps)

export const ganttProps = {
    height: "100%",
    width: "100%",

    // Timeline (equivalent to Bryntum's viewPreset)
    timelineSettings: {
        timelineUnitSize: 60,
        topTier: { unit: "Week", format: "MMM dd" },
        bottomTier: { unit: "Day", format: "d" }
    },

    // Grid setup (equivalent to Bryntum columns)
    columns: [
        { field: "TaskID", headerText: "ID", width: 80 },
        { field: "TaskName", headerText: "Name", width: 250 },
    ],

    // Allow editing
    editSettings: {
        allowEditing: true,
        allowAdding: false,
        allowDeleting: false,
        mode: "Auto"
    },

    // Enable important features
    allowSelection: true,
    allowSorting: true,
    allowFiltering: true,
    showColumnMenu: true,
    gridLines: "Both",

    // Behavior similar to Bryntum autoSetConstraints
    taskFields: {
        id: "TaskID",
        name: "TaskName",
        startDate: "StartDate",
        duration: "Duration",
        progress: "Progress",
        parentID: "ParentID"
    },

    // Auto-load data (instead of transport.load.url)
    dataSourceUrl: "/api/tasks"
};
