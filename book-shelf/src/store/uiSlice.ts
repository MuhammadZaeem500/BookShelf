import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface UiState {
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
