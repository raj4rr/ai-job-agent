package com.raj4rr.jobagent.service;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import java.io.*;
@Component
public class CvParser {
 public String parse(MultipartFile f) throws IOException {
  String name=f.getOriginalFilename()==null?"":f.getOriginalFilename().toLowerCase();
  if(name.endsWith(".pdf")) { try(var doc=Loader.loadPDF(f.getBytes())) { return new PDFTextStripper().getText(doc); } }
  if(name.endsWith(".docx")) { try(var doc=new XWPFDocument(f.getInputStream())) { return doc.getParagraphs().stream().map(p->p.getText()).reduce("",(a,b)->a+b+"\n"); } }
  if(name.endsWith(".txt")) return new String(f.getBytes(),java.nio.charset.StandardCharsets.UTF_8);
  throw new IllegalArgumentException("Supported CV formats: PDF, DOCX, TXT");
 }
}
