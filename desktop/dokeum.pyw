# -*- coding: utf-8 -*-
"""가사 독음 달기 - 일본어/중국어 가사에 한글 독음을 붙여 줍니다."""
import os
import sys
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dokeum_core as core  # noqa: E402

FONT = ("맑은 고딕", 12)


class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("가사 독음 달기")
        self.geometry("1100x700")
        self.minsize(800, 500)
        try:
            self.iconbitmap(os.path.join(HERE, "icon.ico"))
        except Exception:
            pass

        self.lang = tk.StringVar(value="ja")
        self.layout_ = tk.StringVar(value="below")
        self.long_ = tk.StringVar(value="keep")

        bar = ttk.Frame(self, padding=8)
        bar.pack(fill="x")
        ttk.Label(bar, text="언어").pack(side="left")
        ttk.Radiobutton(bar, text="일본어", variable=self.lang, value="ja",
                        command=self._sync).pack(side="left", padx=(6, 0))
        ttk.Radiobutton(bar, text="중국어", variable=self.lang, value="zh",
                        command=self._sync).pack(side="left", padx=(6, 16))
        ttk.Label(bar, text="출력").pack(side="left")
        ttk.Radiobutton(bar, text="원문 아래에 독음", variable=self.layout_,
                        value="below").pack(side="left", padx=(6, 0))
        ttk.Radiobutton(bar, text="독음만", variable=self.layout_,
                        value="only").pack(side="left", padx=(6, 16))
        self.long_frame = ttk.Frame(bar)
        self.long_frame.pack(side="left")
        ttk.Label(self.long_frame, text="장음").pack(side="left")
        for txt, val in (("우·이 그대로(토우쿄우)", "keep"), ("모음 늘임(토오쿄오)", "repeat"),
                         ("생략(토쿄)", "skip")):
            ttk.Radiobutton(self.long_frame, text=txt, variable=self.long_,
                            value=val).pack(side="left", padx=(6, 0))

        bar2 = ttk.Frame(self, padding=(8, 0, 8, 8))
        bar2.pack(fill="x")
        ttk.Button(bar2, text="변환 (Ctrl+Enter)", command=self.run).pack(side="left")
        ttk.Button(bar2, text="결과 복사", command=self.copy).pack(side="left", padx=6)
        ttk.Button(bar2, text="텍스트 파일 열기", command=self.open_file).pack(side="left")
        ttk.Button(bar2, text="결과 저장", command=self.save).pack(side="left", padx=6)
        ttk.Button(bar2, text="지우기", command=self.clear).pack(side="left")
        self.status = ttk.Label(bar2, text="가사를 왼쪽에 붙여넣고 변환을 누르세요.")
        self.status.pack(side="right")

        panes = ttk.PanedWindow(self, orient="horizontal")
        panes.pack(fill="both", expand=True, padx=8, pady=(0, 8))
        self.src = self._box(panes, "원문 가사")
        self.dst = self._box(panes, "독음 결과")
        self.bind("<Control-Return>", lambda e: self.run())
        self._sync()

    def _box(self, panes, title):
        fr = ttk.LabelFrame(panes, text=title, padding=4)
        txt = tk.Text(fr, wrap="word", font=FONT, undo=True)
        sb = ttk.Scrollbar(fr, command=txt.yview)
        txt.configure(yscrollcommand=sb.set)
        sb.pack(side="right", fill="y")
        txt.pack(side="left", fill="both", expand=True)
        panes.add(fr, weight=1)
        return txt

    def _sync(self):
        if self.lang.get() == "ja":
            self.long_frame.pack(side="left")
        else:
            self.long_frame.pack_forget()

    def run(self):
        text = self.src.get("1.0", "end").strip("\n")
        if not text.strip():
            self.status.config(text="원문이 비어 있습니다.")
            return
        self.status.config(text="변환 중…")
        self.update_idletasks()
        try:
            res = core.convert(text, self.lang.get(), self.layout_.get(), self.long_.get())
        except Exception as e:  # noqa: BLE001
            messagebox.showerror("오류", f"변환에 실패했습니다.\n{e}")
            self.status.config(text="오류")
            return
        self.dst.delete("1.0", "end")
        self.dst.insert("1.0", res)
        self.status.config(text="완료")

    def copy(self):
        self.clipboard_clear()
        self.clipboard_append(self.dst.get("1.0", "end").rstrip("\n"))
        self.status.config(text="결과를 복사했습니다.")

    def open_file(self):
        path = filedialog.askopenfilename(filetypes=[("텍스트", "*.txt"), ("모든 파일", "*.*")])
        if not path:
            return
        for enc in ("utf-8-sig", "cp949", "utf-16"):
            try:
                with open(path, encoding=enc) as f:
                    data = f.read()
                break
            except (UnicodeDecodeError, UnicodeError):
                continue
        else:
            messagebox.showerror("오류", "파일 인코딩을 읽을 수 없습니다.")
            return
        self.src.delete("1.0", "end")
        self.src.insert("1.0", data)

    def save(self):
        data = self.dst.get("1.0", "end").rstrip("\n")
        if not data:
            return
        path = filedialog.asksaveasfilename(defaultextension=".txt",
                                            filetypes=[("텍스트", "*.txt")])
        if path:
            with open(path, "w", encoding="utf-8-sig") as f:
                f.write(data + "\n")
            self.status.config(text="저장했습니다.")

    def clear(self):
        self.src.delete("1.0", "end")
        self.dst.delete("1.0", "end")


if __name__ == "__main__":
    App().mainloop()
