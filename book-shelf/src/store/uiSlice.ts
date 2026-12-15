import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// Client-only UI state shared across the app shell (not server data)
export interface UiState {
  // Id of the modal that is open, or null when none is
  activeModal: string | null;
}

const initialState: UiState = { activeModal: null };

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    openModal(state, action: PayloadAction<string>) {
      state.activeModal = action.payload;
    },
    closeModal(state) {
      state.activeModal = null;
    },
  },
});

export const { openModal, closeModal } = uiSlice.actions;
export default uiSlice.reducer;
