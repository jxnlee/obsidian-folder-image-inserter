import {
  App,
  Editor,
  FuzzySuggestModal,
  MarkdownFileInfo,
  MarkdownView,
  Notice,
  Plugin,
  TFile,
  TFolder,
} from "obsidian";

const IMAGE_EXTENSIONS = new Set([
  "png", "jpg", "jpeg", "gif", "bmp", "svg", "webp", "avif", "tif", "tiff",
]);

export default class FolderImageInserter extends Plugin {
  async onload() {
    // Command palette: pick a folder, insert its images at the cursor
    this.addCommand({
      id: "insert-folder-images",
      name: "Insert all images from a folder",
      editorCallback: (editor: Editor, ctx: MarkdownView | MarkdownFileInfo) => {
        new FolderPickerModal(this.app, (folder) => {
          this.insertImages(editor, ctx.file, folder);
        }).open();
      },
    });

    // Right-click a folder in the file explorer
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!(file instanceof TFolder)) return;
        menu.addItem((item) =>
          item
            .setTitle("Insert images into current note")
            .setIcon("images")
            .onClick(() => {
              const view = this.app.workspace.getActiveViewOfType(MarkdownView);
              if (!view) {
                new Notice("Open a note in editing mode first.");
                return;
              }
              this.insertImages(view.editor, view.file, file);
            })
        );
      })
    );
  }

  insertImages(editor: Editor, note: TFile | null, folder: TFolder) {
    const images = folder.children
      .filter(
        (f): f is TFile =>
          f instanceof TFile && IMAGE_EXTENSIONS.has(f.extension.toLowerCase())
      )
      // Natural sort: img2 comes before img10
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
      );

    if (images.length === 0) {
      new Notice(`No images found in "${folder.path || "/"}".`);
      return;
    }

    const sourcePath = note?.path ?? "";
    const text = images
      .map((img) => `![[${this.app.metadataCache.fileToLinktext(img, sourcePath, false)}]]`)
      .join("\n");

    editor.replaceSelection(text + "\n");
    new Notice(`Inserted ${images.length} image${images.length === 1 ? "" : "s"}.`);
  }
}

class FolderPickerModal extends FuzzySuggestModal<TFolder> {
  constructor(app: App, private onChoose: (folder: TFolder) => void) {
    super(app);
    this.setPlaceholder("Choose a folder of images…");
  }

  getItems(): TFolder[] {
    return this.app.vault
      .getAllLoadedFiles()
      .filter((f): f is TFolder => f instanceof TFolder);
  }

  getItemText(folder: TFolder): string {
    return folder.path || "/";
  }

  onChooseItem(folder: TFolder): void {
    this.onChoose(folder);
  }
}
