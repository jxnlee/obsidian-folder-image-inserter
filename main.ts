import {
  App,
  Editor,
  FuzzySuggestModal,
  MarkdownView,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  TFolder,
  normalizePath,
} from "obsidian";

interface FolderImageInserterSettings {
  /** Vault path the folder picker is limited to; empty = whole vault. */
  defaultFolder: string;
}

const DEFAULT_SETTINGS: FolderImageInserterSettings = {
  defaultFolder: "",
};

const IMAGE_EXTENSIONS = new Set([
  "png", "jpg", "jpeg", "gif", "bmp", "svg", "webp", "avif", "tif", "tiff",
]);

export default class FolderImageInserter extends Plugin {
  settings: FolderImageInserterSettings = { ...DEFAULT_SETTINGS };

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new FolderImageInserterSettingTab(this.app, this));

    // Command palette: pick a folder, insert its images at the cursor
    this.addCommand({
      id: "insert-folder-images",
      name: "Insert all images from a folder",
      editorCallback: (editor: Editor) => {
        new FolderPickerModal(this.app, this.getSearchRoot(), (folder) => {
          this.insertImages(editor, folder);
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
              this.insertImages(view.editor, file);
            })
        );
      })
    );
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  /**
   * The folder the picker searches under: the default folder if one is set and
   * exists, otherwise null (search the whole vault).
   */
  getSearchRoot(): TFolder | null {
    const raw = this.settings.defaultFolder.trim();
    if (!raw || raw === "/") return null;
    const folder = this.app.vault.getAbstractFileByPath(normalizePath(raw));
    if (folder instanceof TFolder) return folder;
    new Notice(`Default folder "${raw}" not found; searching the whole vault.`);
    return null;
  }

  insertImages(editor: Editor, folder: TFolder) {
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

    // Full vault-relative path so same-named images in different folders never collide
    const text = images
      .map((img) => `![[${img.path}]]`)
      .join("\n");

    editor.replaceSelection(text + "\n");
    new Notice(`Inserted ${images.length} image${images.length === 1 ? "" : "s"}.`);
  }
}

class FolderPickerModal extends FuzzySuggestModal<TFolder> {
  constructor(
    app: App,
    private root: TFolder | null,
    private onChoose: (folder: TFolder) => void
  ) {
    super(app);
    this.setPlaceholder(
      root ? `Choose a folder of images in "${root.path}"…` : "Choose a folder of images…"
    );
  }

  getItems(): TFolder[] {
    const folders = this.app.vault
      .getAllLoadedFiles()
      .filter((f): f is TFolder => f instanceof TFolder);
    const root = this.root;
    if (!root) return folders;
    // The default folder itself plus everything nested under it
    return folders.filter(
      (f) => f.path === root.path || f.path.startsWith(root.path + "/")
    );
  }

  getItemText(folder: TFolder): string {
    return folder.path || "/";
  }

  onChooseItem(folder: TFolder): void {
    this.onChoose(folder);
  }
}

class FolderImageInserterSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: FolderImageInserter) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Default folder")
      .setDesc(
        "Only folders inside this one (including itself) are offered in the folder picker. " +
          "Leave empty to search every folder from the vault root."
      )
      .addText((text) =>
        text
          .setPlaceholder("e.g. Attachments")
          .setValue(this.plugin.settings.defaultFolder)
          .onChange(async (value) => {
            this.plugin.settings.defaultFolder = value.trim();
            await this.plugin.saveSettings();
          })
      );
  }
}
