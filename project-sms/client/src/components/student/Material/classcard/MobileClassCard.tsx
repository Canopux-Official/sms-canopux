import React from "react";
import {
  Box,
  Typography,
  Chip,
  IconButton,
  Paper,
} from "@mui/material";
import {
  Folder,
  MoreVert,
  CalendarToday,
} from "@mui/icons-material";
import type { Node } from "../../../admin/Material/types/node";
import { formatDate, getNameLabel } from "../utils/nodeHelpers";

export const MobileClassCard: React.FC<{
  node: Node;
  onClick: () => void;
  isHighlighted?: boolean;
}> = ({ node, onClick, isHighlighted = false }) => {

  const streamLabel = getNameLabel(node.stream);
  const examLabel = getNameLabel(node.targetExam);

  const createdDate = formatDate(node.createdAt);

  return (
    <Paper
      id={`material-item-${node._id}`}
      onClick={onClick}
      elevation={0}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: 2,
        cursor: "pointer",
        backgroundColor: isHighlighted ? "#fff9e6" : "white",
        borderBottom: "1px solid #e0e0e0",
        transition: "background-color 0.2s ease",
        "&:hover": {
          backgroundColor: isHighlighted ? "#fff9e6" : "#f5f5f5",
        },
        "&:active": {
          backgroundColor: "#eeeeee",
        },
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: 2,
          backgroundColor: "#f5f5f5",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Folder sx={{ color: "#757575", fontSize: 28 }} />
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="body1"
          sx={{
            fontWeight: 600,
            fontSize: "0.95rem",
            color: "#212121",
            mb: 0.5,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {node.heading}
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          {createdDate && (
            <>
              <Typography
                variant="caption"
                sx={{ color: "#9e9e9e", fontSize: "0.7rem" }}
              >
                •
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <CalendarToday sx={{ fontSize: 12, color: "#9e9e9e" }} />
                <Typography
                  variant="caption"
                  sx={{ color: "#757575", fontSize: "0.7rem" }}
                >
                  {createdDate}
                </Typography>
              </Box>
            </>
          )}
        </Box>

        {(streamLabel || examLabel) && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5, flexWrap: "wrap" }}>
            {streamLabel && (
              <Chip
                label={streamLabel}
                size="small"
                sx={{
                  height: 20,
                  fontSize: "0.65rem",
                  backgroundColor: "#f5f5f5",
                  color: "#546e7a",
                }}
              />
            )}
            {examLabel && (
              <Chip
                label={examLabel}
                size="small"
                variant="outlined"
                sx={{
                  height: 20,
                  fontSize: "0.65rem",
                  borderColor: "#bdbdbd",
                  color: "#546e7a",
                }}
              />
            )}
          </Box>
        )}
      </Box>

      <IconButton
        size="small"
        onClick={(e) => {
          e.stopPropagation();
        }}
        sx={{
          flexShrink: 0,
          color: "#9e9e9e",
        }}
      >
        <MoreVert />
      </IconButton>
    </Paper>
  );
};
