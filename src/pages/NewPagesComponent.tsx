import {ReactNode, useEffect, useState} from 'react';
import {useAppDispatch, useAppSelector} from "../hooks.ts";
import {useTranslation} from "react-i18next";
import Typography from "@mui/material/Typography";
import {Page} from "../model/page/Page.ts";
import {formatDate} from "../service/Common.ts";
import {loadingOff, loadingOn} from "../redux/loadingSlice.ts";
import {Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow} from '@mui/material';
import {Link} from "react-router-dom";
import {fetchNewPages} from "../service/PageService.ts";
import {usePagination} from "../service/usePagination.ts";
import AppTablePagination from "../components/AppTablePagination.tsx";

export default function NewPagesComponent() : ReactNode | null {

    const { t } = useTranslation();
    const token = useAppSelector((state) => state.loggedUser.token);
    const [pages, setPages] = useState<Page[]>([]);
    const { page, pageSize, handleChangePage, handleChangeRowsPerPage } = usePagination();

    const dispatch = useAppDispatch();

    useEffect(() => {
        document.title = import.meta.env.VITE_SITE_TITLE + ' - ' + t("New pages");

        dispatch(loadingOn());
        fetchNewPages(page, pageSize, token).then((data : Page[]) => {
            setPages(data);
        }).finally(() => {
            dispatch(loadingOff());
        });
    }, [page, pageSize, token, dispatch, t]);

    return (
        <>
            <Typography variant="h2">{t("New pages")}</Typography>
            <TableContainer component={Paper}>
                <Table size="small" aria-label={t("a dense table")}>
                    <TableHead>
                        <TableRow>
                            <TableCell>{t("Title")}</TableCell>
                            <TableCell align="right">{t("Creation date")}</TableCell>
                            <TableCell align="right">{t("Creator")}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {pages.map((row : Page) => (
                            <TableRow
                                key={row.slug}
                                sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                            >
                                <TableCell component="th" scope="row" style={{whiteSpace: "normal", wordBreak: "break-word"}}>
                                    <Link to={'/page/' + encodeURIComponent(row.title)}>{row.title}</Link>
                                </TableCell>
                                <TableCell align="right">{formatDate(row.creationDate)}</TableCell>
                                <TableCell align="right"><Link to={'/user/' + encodeURIComponent(row.creator?.username ?? '')}>{row.creator?.username}</Link></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                {pages.length === 0 && (
                    <Typography sx={{ p: 2 }}>{t("No new pages found.")}</Typography>
                )}
                <AppTablePagination
                    page={page}
                    pageSize={pageSize}
                    itemCount={pages.length}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                />
            </TableContainer>
        </>
    );
}
